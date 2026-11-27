/** Pure rules that stop the voice loop from spamming the server or ignoring the student. */

export const MAX_SILENT_RETRIES = 2;

export interface TurnInput {
  transcript: string;
  audioBytes: number;
  serverSttAvailable: boolean;
  command: "answer" | "skip";
}

/**
 * Without a server STT key the transcript can only come from browser captions, so an empty
 * transcript is answered locally ("please repeat") instead of sending a useless request.
 */
export function shouldSendTurn(input: TurnInput): boolean {
  if (input.command === "skip") return true;
  if (input.transcript.trim()) return true;
  return input.serverSttAvailable && input.audioBytes > 0;
}

/** Audio is only uploaded when the server can transcribe it (saves MBs per turn otherwise). */
export function shouldUploadAudio(serverSttAvailable: boolean, audioBytes: number): boolean {
  return serverSttAvailable && audioBytes > 0;
}

/** After repeated unheard attempts, stop auto-listening and let the student tap the mic. */
export function nextRetryState(retries: number, heard: boolean): { retries: number; pauseAutoListen: boolean } {
  if (heard) return { retries: 0, pauseAutoListen: false };
  const next = retries + 1;
  return { retries: next, pauseAutoListen: next >= MAX_SILENT_RETRIES };
}
