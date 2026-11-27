/** Live captions via the browser's speech recognition (free, streams while the student talks). */
import type { SpeechRecognizer, SpeechRecognizerCtor, SpeechResultEvent } from "@/types/speech";

export interface CaptionState {
  finalText: string;
  interim: string;
  confidence: number | null;
}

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

  constructor(private readonly onChange: (state: CaptionState) => void) {}

  static supported(): boolean {
    return recognizerCtor() !== null;
  }

  start(lang: string): void {
    const Ctor = recognizerCtor();
    this.state = { finalText: "", interim: "", confidence: null };
    this.confidences = [];
    this.onChange(this.state);
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => this.handle(event);
    rec.onerror = () => undefined;
    rec.onend = () => {
      if (this.active) rec.start();
    };
    this.recognizer = rec;
    this.active = true;
    rec.start();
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

  /** Stop and return everything heard, folding any pending interim words into the transcript. */
  stop(): CaptionState {
    this.active = false;
    try {
      this.recognizer?.stop();
    } catch {
      // recognizer was not running
    }
    this.recognizer = null;
    const text = `${this.state.finalText} ${this.state.interim}`.trim();
    return { ...this.state, finalText: text, interim: "" };
  }
}
