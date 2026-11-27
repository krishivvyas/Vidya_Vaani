/** Drives the voice loop: speak -> listen (VAD) -> grade -> speak ... -> scorecard. */
import { LANGUAGES } from "@/data/languages";
import type { LanguageMode } from "@/types/language";
import type { AudioPayload, IngestResponse, TurnResponse } from "@/types/viva";
import { nudgeSpeech, retrySpeech } from "@/utils/feedback";
import { nextRetryState } from "@/utils/turnGuard";
import type { VadEvent } from "@/utils/vad";
import { AudioEngine } from "./audioEngine";
import { type CaptionState, Captioner } from "./captioner";
import { Listener, buildTurnBody } from "./listener";
import { NOT_HEARD, PRACTICE_COMMAND, loadPrefs, savePref } from "./prefs";
import { vivaApi } from "./vivaApi";
import { type ViewState, initialViewState } from "./viewState";

export class VivaController {
  readonly engine = new AudioEngine();
  private state: ViewState = initialViewState;
  private readonly captioner = new Captioner((c) => this.onCaptions(c));
  private readonly listener = new Listener(this.engine, this.captioner);
  private retryAction: (() => Promise<void>) | null = null;
  /** Incremented on every new examiner utterance so stale async flows stop themselves. */
  private flow = 0;
  private silentRetries = 0;

  constructor(private readonly onState: (s: ViewState) => void) {}

  private set(patch: Partial<ViewState>): void {
    this.state = { ...this.state, ...patch };
    this.onState(this.state);
  }

  private get bcp47(): string { return LANGUAGES[this.state.language].bcp47; }

  init(): void {
    this.set({ ...loadPrefs(this.state.language), captionsSupported: Captioner.supported() });
    vivaApi.health().then((h) => this.set({ providers: h.providers })).catch(() => undefined);
  }

  setLanguage(language: LanguageMode): void {
    savePref("languageMode", language);
    this.set({ language });
  }

  setAutoListen(autoListen: boolean): void {
    savePref("autoListen", String(autoListen));
    this.set({ autoListen });
  }

  /** Run an action; on failure show a friendly message with a Retry button instead of crashing. */
  private async guard(action: () => Promise<void>, fallbackPhase?: ViewState["phase"]): Promise<void> {
    this.retryAction = action;
    try {
      this.set({ error: null });
      await action();
    } catch (error) {
      this.listener.cancel();
      const message = error instanceof Error ? error.message : "Something went wrong. Please retry.";
      this.set({ error: message, mode: "idle", ...(fallbackPhase ? { phase: fallbackPhase } : {}) });
    }
  }

  retry(): void { if (this.retryAction) void this.guard(this.retryAction); }

  startSample(sampleId: string): Promise<void> {
    return this.startWith(() => vivaApi.ingestSample(sampleId, this.state.language), "setup");
  }

  startFile(file: File): Promise<void> {
    return this.startWith(() => vivaApi.ingestFile(file, this.state.language), "setup");
  }

  private startWith(load: () => Promise<IngestResponse>, fallback: ViewState["phase"]): Promise<void> {
    return this.guard(async () => {
      this.set({ phase: "loading" });
      await this.enterStudio(await load());
    }, fallback);
  }

  private async enterStudio(res: IngestResponse): Promise<void> {
    this.silentRetries = 0;
    this.set({
      phase: "studio", sessionToken: res.sessionToken, title: res.title, glossary: res.glossary, language: res.language,
      question: res.questions[0]?.text ?? "", questionNumber: 1, total: res.questions.length, transcript: "",
      feedback: res.intro_speech, scores: null, scorecard: null, missing: [], lastStatus: null, notices: res.notices,
    });
    await this.speakThenListen(res.audio);
  }

  /** Returns false if a newer utterance (or a restart) superseded this one. */
  private async speak(audio: AudioPayload): Promise<boolean> {
    const id = ++this.flow;
    this.engine.stopPlayback();
    this.set({ mode: "speaking" });
    await this.engine.play(audio.base64).catch(() => undefined);
    if (id === this.flow && audio.speakWithBrowser) await this.engine.speakText(audio.text, audio.displayText, this.bcp47);
    if (id !== this.flow) return false;
    this.set({ mode: "idle" });
    return true;
  }

  private async speakThenListen(audio: AudioPayload, listenAfter = true): Promise<void> { if ((await this.speak(audio)) && listenAfter && this.state.autoListen) await this.listen(); }

  async listen(): Promise<void> {
    if (this.state.mode === "listening" || this.state.mode === "thinking") return;
    this.engine.stopPlayback();
    this.set({ mode: "listening", captions: { finalText: "", interim: "" } });
    await this.listener.start(this.bcp47, (event) => void this.onVad(event)).catch(() => {
      this.set({ mode: "idle", error: "Microphone permission is needed. Allow mic access in the browser and tap the mic again." });
    });
  }

  private async onVad(event: VadEvent): Promise<void> {
    if (event === "end_of_turn" || event === "max_length") return this.submit();
    if (event !== "nudge") return;
    const lang = this.state.language;
    this.set({ feedback: nudgeSpeech(lang) });
    await this.listener.speakOver(this.bcp47, () => this.engine.speakText(nudgeSpeech(lang, "speech"), nudgeSpeech(lang), this.bcp47));
  }

  toggleMic(): Promise<void> { return this.state.mode === "listening" ? this.submit() : this.listen(); }

  async submit(command: "answer" | "skip" = "answer"): Promise<void> {
    if (this.state.mode === "thinking") return;
    this.set({ mode: "thinking" });
    const heard = await this.listener.finish();
    this.set({ transcript: heard.transcript });
    const body = buildTurnBody(heard, this.state.sessionToken ?? "", this.state.providers?.stt.keySet ?? false, command);
    if (!body) return this.notHeard();
    return this.guard(async () => this.applyTurn(await vivaApi.turn(body)));
  }

  /** Nothing usable was heard: ask again locally (no request); pause auto-listen if it keeps failing. */
  private async notHeard(): Promise<void> {
    const { retries, pauseAutoListen } = nextRetryState(this.silentRetries, false);
    this.silentRetries = retries;
    const lang = this.state.language;
    this.set({ lastStatus: "retry", feedback: pauseAutoListen ? NOT_HEARD : retrySpeech(lang) });
    const say = { text: retrySpeech(lang, "speech"), displayText: retrySpeech(lang) };
    if (await this.speak({ base64: "", mime: "audio/wav", speakWithBrowser: true, ...say })) {
      if (!pauseAutoListen && this.state.autoListen) await this.listen();
    }
  }

  private async applyTurn(res: TurnResponse): Promise<void> {
    const { retries, pauseAutoListen } = nextRetryState(this.silentRetries, res.status !== "retry");
    this.silentRetries = retries;
    this.set({
      sessionToken: res.session_token,
      transcript: res.transcript || this.state.transcript, feedback: pauseAutoListen ? NOT_HEARD : res.feedback_speech, missing: res.missing_concepts,
      scores: res.scores ?? this.state.scores, lastStatus: res.status, question: res.next_question ?? this.state.question,
      questionNumber: res.question_number, total: res.total_questions, notices: res.notices,
    });
    if (res.status === "complete") this.set({ phase: "scorecard", scorecard: res.scorecard });
    await this.speakThenListen(res.audio, res.status !== "complete" && !pauseAutoListen);
  }

  private onCaptions(c: CaptionState): void {
    this.set({ captions: { finalText: c.finalText, interim: c.interim } });
    if (this.state.phase === "scorecard" && PRACTICE_COMMAND.test(`${c.finalText} ${c.interim}`.toLowerCase())) {
      this.captioner.stopNow();
      void this.practiceWeak();
    }
  }

  /** Voice command on the scorecard: say "practice" (or "fari" / "phir se" / "punha"). */
  listenForCommand(): void { this.captioner.start(this.bcp47); }

  practiceWeak(): Promise<void> {
    const token = this.state.sessionToken ?? "";
    return this.startWith(() => vivaApi.practice(token), "scorecard");
  }

  restart(): void {
    this.flow += 1;
    this.engine.stopPlayback();
    this.listener.cancel();
    this.set({ ...initialViewState, language: this.state.language, providers: this.state.providers, captionsSupported: this.state.captionsSupported, autoListen: this.state.autoListen });
  }
}
