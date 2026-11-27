/** One listening session: mic capture + VAD + live captions, started and finished together. */
import { bytesToBase64 } from "@/utils/base64";
import { shouldSendTurn, shouldUploadAudio } from "@/utils/turnGuard";
import type { VadEvent } from "@/utils/vad";
import type { AudioEngine } from "./audioEngine";
import type { CaptionState, Captioner } from "./captioner";

export interface Heard {
  wav: Uint8Array;
  transcript: string;
  confidence: number | null;
}

export class Listener {
  private listening = false;

  constructor(private readonly engine: AudioEngine, private readonly captioner: Captioner) {}

  get active(): boolean {
    return this.listening;
  }

  async start(lang: string, onVad: (event: VadEvent) => void): Promise<void> {
    this.listening = true;
    this.captioner.start(lang);
    try {
      await this.engine.startCapture(onVad);
    } catch (error) {
      this.cancel();
      throw error;
    }
  }

  /** Stop the mic and wait for the recognizer's final words before returning the answer. */
  async finish(): Promise<Heard> {
    if (!this.listening) return { wav: new Uint8Array(0), transcript: "", confidence: null };
    this.listening = false;
    const wav = this.engine.stopCapture();
    const captions: CaptionState = await this.captioner.stopAndFlush();
    return { wav, transcript: captions.finalText, confidence: captions.confidence };
  }

  /** Mute mic + captions while the examiner talks (browser voices bypass echo cancellation). */
  async speakOver(lang: string, speak: () => Promise<void>): Promise<void> {
    this.engine.setMuted(true);
    const kept = this.captioner.stopNow().finalText;
    try {
      await speak();
    } finally {
      this.engine.setMuted(false);
      if (this.listening) this.captioner.start(lang, kept);
    }
  }

  cancel(): void {
    this.listening = false;
    this.engine.releaseMic();
    this.captioner.stopNow();
  }
}

export interface TurnBody {
  sessionToken: string;
  audioBase64: string;
  clientTranscript: string;
  clientConfidence: number | null;
  command: "answer" | "skip";
}

/** Build the /api/viva/turn body, or null when nothing usable was heard (answer locally instead). */
export function buildTurnBody(heard: Heard, token: string, serverStt: boolean, command: "answer" | "skip"): TurnBody | null {
  if (!shouldSendTurn({ transcript: heard.transcript, audioBytes: heard.wav.length, serverSttAvailable: serverStt, command })) return null;
  return {
    sessionToken: token,
    audioBase64: shouldUploadAudio(serverStt, heard.wav.length) ? bytesToBase64(heard.wav) : "",
    clientTranscript: heard.transcript,
    clientConfidence: heard.confidence,
    command,
  };
}
