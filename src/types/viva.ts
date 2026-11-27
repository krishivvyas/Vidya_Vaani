import type { LanguageMode } from "./language";

export interface RubricPoint {
  concept: string;
  keywords: string[];
}

export interface VivaQuestion {
  id: string;
  topic: string;
  text: string;
  /** Native-script version for the voice (falls back to `text`). */
  speech?: string;
  rubric: RubricPoint[];
}

export interface PublicQuestion {
  id: string;
  topic: string;
  text: string;
}

export interface Scores {
  conceptual_accuracy: number;
  technical_vocabulary: number;
  clarity: number;
}

export interface TurnResult {
  questionId: string;
  topic: string;
  transcript: string;
  scores: Scores;
  missing: string[];
  skipped: boolean;
}

export interface Session {
  id: string;
  language: LanguageMode;
  title: string;
  glossary: string[];
  chunks: string[];
  questions: VivaQuestion[];
  index: number;
  followUpAsked: boolean;
  pendingFollowUp: string | null;
  results: TurnResult[];
  createdAt: number;
}

export interface Scorecard {
  scores: Scores;
  overall: number;
  readiness: "ready" | "almost" | "practice";
  weakest_topic: string;
  summary_speech: string;
}

export type TurnStatus = "graded" | "follow_up" | "retry" | "skipped" | "complete";

export interface TurnResponse {
  session_token: string;
  status: TurnStatus;
  transcript: string;
  feedback_speech: string;
  missing_concepts: string[];
  next_question: string | null;
  scores: Scores | null;
  scorecard: Scorecard | null;
  question_number: number;
  total_questions: number;
  audio: AudioPayload;
  notices: string[];
}

export interface AudioPayload {
  base64: string;
  mime: "audio/wav";
  speakWithBrowser: boolean;
  /** What the voice says (native script when available). */
  text: string;
  /** Romanized fallback for devices without a voice in the native language. */
  displayText: string;
}

export interface IngestResponse {
  sessionId: string;
  sessionToken: string;
  title: string;
  language: LanguageMode;
  glossary: string[];
  questions: PublicQuestion[];
  intro_speech: string;
  audio: AudioPayload;
  notices: string[];
}
