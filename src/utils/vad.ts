/** Voice-activity detection as a pure state machine, driven by RMS frames from the mic. */
import { VAD } from "@/constants";

export interface VadState {
  speechMs: number;
  silenceMs: number;
  heardSpeech: boolean;
  nudged: boolean;
  elapsedMs: number;
}

export type VadEvent = "none" | "speech_start" | "end_of_turn" | "nudge" | "max_length";

export const initialVadState: VadState = { speechMs: 0, silenceMs: 0, heardSpeech: false, nudged: false, elapsedMs: 0 };

export function rms(frame: Float32Array): number {
  if (frame.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < frame.length; i += 1) sum += (frame[i] ?? 0) ** 2;
  return Math.sqrt(sum / frame.length);
}

/**
 * Short answers so far get the longer 4 s "thinking pause"; once the student is
 * fluent, 2.5 s of silence ends the turn.
 */
export function silenceLimitMs(speechMs: number): number {
  return speechMs < VAD.shortAnswerSpeechMs ? VAD.thinkingPauseMs : VAD.endOfTurnSilenceMs;
}

export function stepVad(state: VadState, level: number, frameMs: number): { state: VadState; event: VadEvent } {
  const elapsedMs = state.elapsedMs + frameMs;
  if (elapsedMs >= VAD.maxRecordingMs) return { state: { ...state, elapsedMs }, event: "max_length" };
  if (level >= VAD.rmsSpeechThreshold) {
    const next = { ...state, elapsedMs, speechMs: state.speechMs + frameMs, silenceMs: 0, heardSpeech: true };
    return { state: next, event: state.heardSpeech ? "none" : "speech_start" };
  }
  const next = { ...state, elapsedMs, silenceMs: state.silenceMs + frameMs };
  if (next.heardSpeech && next.silenceMs >= silenceLimitMs(next.speechMs)) return { state: next, event: "end_of_turn" };
  if (!next.heardSpeech && !next.nudged && next.silenceMs >= VAD.nudgeSilenceMs) {
    return { state: { ...next, nudged: true, silenceMs: 0 }, event: "nudge" };
  }
  return { state: next, event: "none" };
}
