import type { LanguageMode } from "./language";
import type { Scores } from "./viva";

export interface SttInput {
  wav: Uint8Array;
  language: LanguageMode;
  vocabulary: string[];
  clientTranscript: string;
  clientConfidence: number | null;
}

export interface SttResult {
  transcript: string;
  confidence: number;
  provider: string;
}

export interface SttProvider {
  name: string;
  available: boolean;
  transcribe(input: SttInput): Promise<SttResult>;
}

export interface GradeInput {
  question: string;
  rubric: { concept: string; keywords: string[] }[];
  transcript: string;
  context: string;
  glossary: string[];
  language: LanguageMode;
  sttConfidence: number;
}

export interface GradeResult {
  scores: Scores;
  covered: string[];
  missing: string[];
  feedback: string;
  followUp: string;
  /** Native-script versions for the voice; fall back to the romanized fields. */
  feedbackSpeech: string;
  followUpSpeech: string;
  provider: string;
}

export interface GeneratedQuestion {
  topic: string;
  text: string;
  speech?: string;
  rubric: { concept: string; keywords: string[] }[];
}

export interface LlmProvider {
  name: string;
  available: boolean;
  grade(input: GradeInput): Promise<GradeResult>;
  generateQuestions(input: {
    text: string;
    glossary: string[];
    language: LanguageMode;
  }): Promise<GeneratedQuestion[]>;
}

export interface TtsProvider {
  name: string;
  available: boolean;
  synthesize(text: string, language: LanguageMode): Promise<Uint8Array>;
}

export interface ProviderStatus {
  stt: { name: string; keySet: boolean };
  llm: { name: string; keySet: boolean };
  tts: { name: string; keySet: boolean };
}
