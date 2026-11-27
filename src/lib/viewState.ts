import type { LanguageMode } from "@/types/language";
import type { ProviderStatus } from "@/types/providers";
import type { Scorecard, Scores, TurnStatus } from "@/types/viva";

export type Phase = "setup" | "loading" | "studio" | "scorecard";
export type Mode = "idle" | "speaking" | "listening" | "thinking";

export interface ViewState {
  phase: Phase;
  mode: Mode;
  language: LanguageMode;
  sessionToken: string | null;
  title: string;
  glossary: string[];
  question: string;
  questionNumber: number;
  total: number;
  captions: { finalText: string; interim: string };
  transcript: string;
  feedback: string;
  lastStatus: TurnStatus | null;
  missing: string[];
  scores: Scores | null;
  scorecard: Scorecard | null;
  error: string | null;
  notices: string[];
  autoListen: boolean;
  providers: ProviderStatus | null;
  captionsSupported: boolean;
}

export const initialViewState: ViewState = {
  phase: "setup",
  mode: "idle",
  language: "gu-en",
  sessionToken: null,
  title: "",
  glossary: [],
  question: "",
  questionNumber: 1,
  total: 3,
  captions: { finalText: "", interim: "" },
  transcript: "",
  feedback: "",
  lastStatus: null,
  missing: [],
  scores: null,
  scorecard: null,
  error: null,
  notices: [],
  autoListen: true,
  providers: null,
  captionsSupported: true,
};
