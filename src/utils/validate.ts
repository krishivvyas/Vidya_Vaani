import type { LanguageMode } from "@/types/language";
import type { Scores } from "@/types/viva";

export const LANGUAGE_MODES: readonly LanguageMode[] = ["gu-en", "hi-en", "mr-en", "ta-en"];

export function isLanguageMode(value: unknown): value is LanguageMode {
  return typeof value === "string" && (LANGUAGE_MODES as readonly string[]).includes(value);
}

export function toLanguageMode(value: unknown, fallback: LanguageMode = "hi-en"): LanguageMode {
  return isLanguageMode(value) ? value : fallback;
}

/** Clamp to an integer score in [0, 100]; non-finite input becomes 0. */
export function clampScore(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.min(100, Math.max(0, n)));
}

export function isValidScore(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

/** Confidence must be a probability; anything else is treated as unknown (null). */
export function normalizeConfidence(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < 0 || value > 1) return null;
  return value;
}

export function normalizeScores(raw: Partial<Record<keyof Scores, unknown>>): Scores {
  return {
    conceptual_accuracy: clampScore(raw.conceptual_accuracy),
    technical_vocabulary: clampScore(raw.technical_vocabulary),
    clarity: clampScore(raw.clarity),
  };
}

export function isSessionId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9-]{16,64}$/i.test(value);
}
