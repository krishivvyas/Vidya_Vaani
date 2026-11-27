/** Deterministic, warm examiner speech built from phrase templates (offline fallback). */
import { PHRASES, fillTemplate } from "@/data/phrases";
import type { LanguageMode } from "@/types/language";
import type { Scorecard } from "@/types/viva";

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} & ${items[items.length - 1]}`;
}

export function composeFeedback(
  language: LanguageMode,
  accuracy: number,
  covered: readonly string[],
  missing: readonly string[],
  hint: string,
): string {
  const p = PHRASES[language];
  const parts: string[] = [];
  if (covered.length === 0) parts.push(p.weak);
  else parts.push(fillTemplate(accuracy >= 75 ? p.praise : p.partial, { covered: joinList(covered.slice(0, 2)) }));
  if (missing.length > 0) parts.push(fillTemplate(p.missing, { missing: joinList(missing.slice(0, 2)), hint }));
  return parts.join(" ");
}

export function followUpQuestion(language: LanguageMode, concept: string): string {
  return fillTemplate(PHRASES[language].followUpQuestion, { concept });
}

export function announceFollowUp(language: LanguageMode, question: string): string {
  return fillTemplate(PHRASES[language].followUp, { q: question });
}

export function announceNext(language: LanguageMode, question: string): string {
  return fillTemplate(PHRASES[language].next, { q: question });
}

export function introSpeech(language: LanguageMode, total: number, firstQuestion: string): string {
  return fillTemplate(PHRASES[language].intro, { n: total, q: firstQuestion });
}

export function skipSpeech(language: LanguageMode, hint: string): string {
  return fillTemplate(PHRASES[language].skip, { hint });
}

export function summarySpeech(language: LanguageMode, card: Omit<Scorecard, "summary_speech">): string {
  const p = PHRASES[language];
  return fillTemplate(p.summary, { overall: card.overall, level: p[card.readiness], weak: card.weakest_topic });
}

export function retrySpeech(language: LanguageMode): string {
  return PHRASES[language].retry;
}

export function nudgeSpeech(language: LanguageMode): string {
  return PHRASES[language].nudge;
}

/** Shorten a chapter sentence into a one-line hint the examiner can say aloud. */
export function toHint(sentence: string, maxChars = 160): string {
  const clean = sentence.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40))}...`;
}
