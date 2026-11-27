/** Drives the voice loop: speak -> listen (VAD) -> grade -> speak ... -> scorecard. */
import { STORAGE_KEYS } from "@/constants";
import { LANGUAGES } from "@/data/languages";
import type { LanguageMode } from "@/types/language";
import type { AudioPayload, IngestResponse, TurnResponse } from "@/types/viva";
import { bytesToBase64 } from "@/utils/base64";
import { nudgeSpeech } from "@/utils/feedback";
import { isLanguageMode } from "@/utils/validate";
import type { VadEvent } from "@/utils/vad";
import { AudioEngine } from "./audioEngine";
import { type CaptionState, Captioner } from "./captioner";
import { vivaApi } from "./vivaApi";
import { type ViewState, initialViewState } from "./viewState";

const PRACTICE_COMMAND = /practice|weak|fari|phir se|punha|thirumba|प्रैक्टिस|પ્રેક્ટિસ/;

export class VivaController {
  readonly engine = new AudioEngine();
  private state: ViewState = initialViewState;
  private readonly captioner = new Captioner((c) => this.onCaptions(c));
  private retryAction: (() => Promise<void>) | null = null;
  /** Incremented on every new examiner utterance so stale async flows stop themselves. */
  private flow = 0;

  constructor(private readonly listener: (s: ViewState) => void) {}

  private set(patch: Partial<ViewState>): void {
    this.state = { ...this.state, ...patch };
    this.listener(this.state);
  }

  init(): void {
    const saved = window.localStorage.getItem(STORAGE_KEYS.languageMode);
    const auto = window.localStorage.getItem(STORAGE_KEYS.autoListen);
    this.set({ language: isLanguageMode(saved) ? saved : this.state.language, autoListen: auto !== "false", captionsSupported: Captioner.supported() });
    vivaApi.health().then((h) => this.set({ providers: h.providers })).catch(() => undefined);
  }

  setLanguage(language: LanguageMode): void {
    window.localStorage.setItem(STORAGE_KEYS.languageMode, language);
    this.set({ language });
  }

  setAutoListen(autoListen: boolean): void {
    window.localStorage.setItem(STORAGE_KEYS.autoListen, String(autoListen));
    this.set({ autoListen });
  }

  /** Run an action; on failure show a friendly message with a Retry button instead of crashing. */
  private async guard(action: () => Promise<void>, fallbackPhase?: ViewState["phase"]): Promise<void> {
    this.retryAction = action;
    try {
      this.set({ error: null });
      await action();
    } catch (error) {
      this.engine.releaseMic();
      const message = error instanceof Error ? error.message : "Something went wrong. Please retry.";
      this.set({ error: message, mode: "idle", ...(fallbackPhase ? { phase: fallbackPhase } : {}) });
    }
  }

  retry(): void {
    if (this.retryAction) void this.guard(this.retryAction);
  }

  startSample(sampleId: string): Promise<void> {
    return this.guard(async () => {
      this.set({ phase: "loading" });
      await this.enterStudio(await vivaApi.ingestSample(sampleId, this.state.language));
    }, "setup");
  }

  startFile(file: File): Promise<void> {
    return this.guard(async () => {
      this.set({ phase: "loading" });
      await this.enterStudio(await vivaApi.ingestFile(file, this.state.language));
    }, "setup");
  }

  private async enterStudio(res: IngestResponse): Promise<void> {
    this.set({
      phase: "studio", sessionToken: res.sessionToken, title: res.title, glossary: res.glossary, language: res.language,
      question: res.questions[0]?.text ?? "", questionNumber: 1, total: res.questions.length, transcript: "",
      feedback: res.intro_speech, scores: null, scorecard: null, missing: [], lastStatus: null, notices: res.notices,
    });
    if ((await this.speak(res.audio)) && this.state.autoListen) await this.listen();
  }

  /** Returns false if a newer utterance (or a restart) superseded this one. */
  private async speak(audio: AudioPayload): Promise<boolean> {
    const id = ++this.flow;
    this.engine.stopPlayback();
    this.set({ mode: "speaking" });
    await this.engine.play(audio.base64).catch(() => undefined);
    if (id === this.flow && audio.speakWithBrowser) await this.engine.speakText(audio.text, LANGUAGES[this.state.language].bcp47);
    if (id !== this.flow) return false;
    this.set({ mode: "idle" });
    return true;
  }

  async listen(): Promise<void> {
    if (this.state.mode === "listening") return;
    this.engine.stopPlayback();
    this.set({ mode: "listening", captions: { finalText: "", interim: "" } });
    this.captioner.start(LANGUAGES[this.state.language].bcp47);
    try {
      await this.engine.startCapture((event) => void this.onVad(event));
    } catch {
      this.captioner.stop();
      this.set({ mode: "idle", error: "Microphone permission is needed. Allow mic access in the browser and tap the mic again." });
    }
  }

  private async onVad(event: VadEvent): Promise<void> {
    if (event === "end_of_turn" || event === "max_length") return this.submit();
    if (event !== "nudge") return;
    const text = nudgeSpeech(this.state.language);
    this.set({ feedback: text });
    await this.engine.speakText(text, LANGUAGES[this.state.language].bcp47);
  }

  toggleMic(): Promise<void> {
    return this.state.mode === "listening" ? this.submit() : this.listen();
  }

  submit(command: "answer" | "skip" = "answer"): Promise<void> {
    if (this.state.mode === "thinking") return Promise.resolve();
    const wasListening = this.state.mode === "listening";
    const wav = wasListening ? this.engine.stopCapture() : new Uint8Array(0);
    const captions = wasListening ? this.captioner.stop() : { finalText: "", confidence: null };
    this.set({ mode: "thinking", transcript: captions.finalText });
    const body = { sessionToken: this.state.sessionToken ?? "", audioBase64: wav.length ? bytesToBase64(wav) : "", clientTranscript: captions.finalText, clientConfidence: captions.confidence, command };
    return this.guard(async () => this.applyTurn(await vivaApi.turn(body)));
  }

  private async applyTurn(res: TurnResponse): Promise<void> {
    this.set({
      sessionToken: res.session_token,
      transcript: res.transcript || this.state.transcript, feedback: res.feedback_speech, missing: res.missing_concepts,
      scores: res.scores ?? this.state.scores, lastStatus: res.status, question: res.next_question ?? this.state.question,
      questionNumber: res.question_number, total: res.total_questions, notices: res.notices,
    });
    if (res.status === "complete") this.set({ phase: "scorecard", scorecard: res.scorecard });
    const current = await this.speak(res.audio);
    if (current && res.status !== "complete" && this.state.autoListen) await this.listen();
  }

  private onCaptions(c: CaptionState): void {
    this.set({ captions: { finalText: c.finalText, interim: c.interim } });
    const heard = `${c.finalText} ${c.interim}`.toLowerCase();
    if (this.state.phase === "scorecard" && PRACTICE_COMMAND.test(heard)) {
      this.captioner.stop();
      void this.practiceWeak();
    }
  }

  /** Voice command on the scorecard: say "practice" (or "fari" / "phir se" / "punha"). */
  listenForCommand(): void {
    this.set({ captions: { finalText: "", interim: "" } });
    this.captioner.start(LANGUAGES[this.state.language].bcp47);
  }

  practiceWeak(): Promise<void> {
    const id = this.state.sessionToken;
    return this.guard(async () => {
      if (!id) throw new Error("Session missing. Please restart.");
      this.set({ phase: "loading" });
      await this.enterStudio(await vivaApi.practice(id));
    }, "scorecard");
  }

  restart(): void {
    this.flow += 1;
    this.engine.stopPlayback();
    this.engine.releaseMic();
    this.captioner.stop();
    this.set({ ...initialViewState, language: this.state.language, providers: this.state.providers, captionsSupported: this.state.captionsSupported, autoListen: this.state.autoListen });
  }
}
