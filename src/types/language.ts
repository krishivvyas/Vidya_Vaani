export type LanguageMode = "en" | "gu-en" | "hi-en" | "mr-en" | "ta-en";

export interface LanguageInfo {
  mode: LanguageMode;
  label: string;
  nativeLabel: string;
  bcp47: string;
  example: string;
}

export interface LanguageDetection {
  primary: "en" | "gu" | "hi" | "mr" | "ta" | "unknown";
  englishRatio: number;
  codeMixed: boolean;
}
