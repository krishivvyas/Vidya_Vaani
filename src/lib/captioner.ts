/** Live captions via the browser's speech recognition (free, streams while the student talks). */
import { VAD } from "@/constants";
import type { SpeechRecognizer, SpeechRecognizerCtor, SpeechResultEvent } from "@/types/speech";

export interface CaptionState {
  finalText: string;
  interim: string;
  confidence: number | null;
}

/** Errors after which restarting is pointless (and would spam the speech service). */
const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed", "language-not-supported", "audio-capture", "bad-grammar"]);
const MAX_RESTARTS = 12;
const RESTART_DELAY_MS = 300;
const FLUSH_WAIT_MS = 1500;

function recognizerCtor(): SpeechRecognizerCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognizerCtor; webkitSpeechRecognition?: SpeechRecognizerCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class Captioner {
  private recognizer: SpeechRecognizer | null = null;
  private state: CaptionState = { finalText: "", interim: "", confidence: null };
  private confidences: number[] = [];
  private active = false;
  private restarts = 0;
  private ended: (() => void) | null = null;
  fatalError: string | null = null;

  constructor(private readonly onChange: (state: CaptionState) => void) {}

  static supported(): boolean {
    return recognizerCtor() !== null;
  }

  /** `keep` carries words heard before a pause (e.g. while the examiner gave a nudge). */
  start(lang: string, keep = ""): void {
    this.stopNow();
    this.state = { finalText: keep, interim: "", confidence: null };
    this.confidences = [];
    this.restarts = 0;
    this.onChange(this.state);
    const Ctor = recognizerCtor();
    if (!Ctor || this.fatalError) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => this.handle(event);
    rec.onerror = (event) => {
      if (FATAL_ERRORS.has(event.error)) this.fatalError = event.error;
    };
    rec.onend = () => this.onEnd(rec);
    this.recognizer = rec;
    this.active = true;
    this.safeStart(rec);
  }

  /** Chrome/Edge end recognition after silence or errors; restart gently, never in a tight loop. */
  private onEnd(rec: SpeechRecognizer): void {
    this.ended?.();
    if (!this.active || rec !== this.recognizer) return;
    if (this.fatalError || this.restarts >= MAX_RESTARTS) {
      this.active = false;
      return;
    }
    this.restarts += 1;
    setTimeout(() => {
      if (this.active && rec === this.recognizer) this.safeStart(rec);
    }, RESTART_DELAY_MS);
  }

  private safeStart(rec: SpeechRecognizer): void {
    try {
      rec.start();
    } catch {
      // already started
    }
  }

  private handle(event: SpeechResultEvent): void {
    let interim = "";
    let finalText = this.state.finalText;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const best = result?.[0];
      if (!result || !best) continue;
      if (result.isFinal) {
        finalText = `${finalText} ${best.transcript}`.trim();
        this.confidences.push(best.confidence);
      } else interim += best.transcript;
    }
    const confidence = this.confidences.length ? this.confidences.reduce((a, b) => a + b, 0) / this.confidences.length : null;
    this.state = { finalText, interim, confidence };
    this.onChange(this.state);
  }

  private snapshot(): CaptionState {
    const text = `${this.state.finalText} ${this.state.interim}`.trim();
    return { ...this.state, finalText: text, interim: "" };
  }

  /** Stop immediately (no waiting) and discard the recognizer. */
  stopNow(): CaptionState {
    this.active = false;
    const rec = this.recognizer;
    this.recognizer = null;
    try {
      rec?.abort();
    } catch {
      // not running
    }
    return this.snapshot();
  }

  /**
   * Stop and WAIT for the recognizer's final result: reading captions immediately loses the
   * last words (or the whole answer), which made answers look ignored.
   */
  async stopAndFlush(): Promise<CaptionState> {
    const rec = this.recognizer;
    this.active = false;
    if (!rec) return this.snapshot();
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, Math.min(FLUSH_WAIT_MS, VAD.endOfTurnSilenceMs));
      this.ended = () => {
        clearTimeout(timer);
        resolve();
      };
      try {
        rec.stop();
      } catch {
        resolve();
      }
    });
    this.ended = null;
    this.recognizer = null;
    return this.snapshot();
  }
}
