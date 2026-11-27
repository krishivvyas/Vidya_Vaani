/** Minimal Web Speech API typings (not shipped in lib.dom for every TS version). */
export interface SpeechAlternative {
  transcript: string;
  confidence: number;
}

export interface SpeechResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechAlternative | undefined;
}

export interface SpeechResultEvent {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechResult | undefined };
}

export interface SpeechRecognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognizerCtor = new () => SpeechRecognizer;
