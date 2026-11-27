import type { LanguageMode } from "@/types/language";
import type { RubricPoint } from "@/types/viva";

export interface SampleQuestion {
  topic: string;
  text: Record<LanguageMode, string>;
  /** Native-script question for the voice. */
  speech: Partial<Record<LanguageMode, string>>;
  rubric: RubricPoint[];
}

export interface SampleChapter {
  id: string;
  title: string;
  subject: string;
  text: string;
  questions: SampleQuestion[];
}
