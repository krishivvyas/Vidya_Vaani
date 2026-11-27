/**
 * Deterministic, warm examiner speech built from phrase templates (offline fallback).
 * Every function has a `variant`: "display" = romanized text for the screen,
 * "speech" = native script for the voice (falls back to romanized where none exists).
 */
import { PHRASES, type PhraseSet, fillTemplate } from "@/data/phrases";
import { SPEECH_AND, SPEECH_PHRASES } from "@/data/speechPhrases";
import type { LanguageMode } from "@/types/language";
import type { Scorecard } from "@/types/viva";

export type Variant = "display" | "speech";

export interface Utterance {
  display: string;
  speech: string;
}

export function phrasesFor(language: LanguageMode, variant: Variant = "display"): PhraseSet {
  return variant === "speech" ? (SPEECH_PHRASES[language] ?? PHRASES[language]) : PHRASES[language];
}

/** Build both variants of an utterance from one template function. */
export function both(build: (variant: Variant) => string): Utterance {
  return { display: build("display"), speech: build("speech") };
}

/** Spoken list joining ("A, B aur C") instead of "&", which TTS reads awkwardly. */
function joinList(items: readonly string[], language: LanguageMode, variant: Variant): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${SPEECH_AND[language][variant]} ${items[items.length - 1]}`;
}

export function composeFeedback(
  language: LanguageMode,
  accuracy: number,
  covered: readonly string[],
  missing: readonly string[],
  hint: string,
  variant: Variant = "display",
): string {
  const p = phrasesFor(language, variant);
  const parts: string[] = [];
  if (covered.length === 0) parts.push(p.weak);
  else parts.push(fillTemplate(accuracy >= 75 ? p.praise : p.partial, { covered: joinList(covered.slice(0, 2), language, variant) }));
  if (missing.length > 0) parts.push(fillTemplate(p.missing, { missing: joinList(missing.slice(0, 2), language, variant), hint }));
  return parts.join(" ");
}

export function followUpQuestion(language: LanguageMode, concept: string, variant: Variant = "display"): string {
  return fillTemplate(phrasesFor(language, variant).followUpQuestion, { concept });
}

export function announceFollowUp(language: LanguageMode, question: string, variant: Variant = "display"): string {
  return fillTemplate(phrasesFor(language, variant).followUp, { q: question });
}

export function announceNext(language: LanguageMode, question: string, variant: Variant = "display"): string {
  return fillTemplate(phrasesFor(language, variant).next, { q: question });
}

export function introSpeech(language: LanguageMode, total: number, firstQuestion: string, variant: Variant = "display"): string {
  return fillTemplate(phrasesFor(language, variant).intro, { n: total, q: firstQuestion });
}

export function skipSpeech(language: LanguageMode, hint: string, variant: Variant = "display"): string {
  return fillTemplate(phrasesFor(language, variant).skip, { hint });
}

export function summarySpeech(language: LanguageMode, card: Omit<Scorecard, "summary_speech">, variant: Variant = "display"): string {
  const p = phrasesFor(language, variant);
  return fillTemplate(p.summary, { overall: card.overall, level: p[card.readiness], weak: card.weakest_topic });
}

export function retrySpeech(language: LanguageMode, variant: Variant = "display"): string {
  return phrasesFor(language, variant).retry;
}

export function nudgeSpeech(language: LanguageMode, variant: Variant = "display"): string {
  return phrasesFor(language, variant).nudge;
}

/** Shorten a chapter sentence into a one-line hint the examiner can say aloud. */
export function toHint(sentence: string, maxChars = 160): string {
  const clean = sentence.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40))}...`;
}
