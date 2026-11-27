/** Pure scoring and threshold math. No I/O, no UI: fully unit-testable. */
import { SCORING } from "@/constants";
import type { RubricPoint, Scorecard, Scores, TurnResult } from "@/types/viva";
import { glossText } from "./gloss";
import { fuzzyContains, normalizeText } from "./phonetic";
import { clampScore } from "./validate";

const FILLERS = new Set(["umm", "um", "uh", "hmm", "matlab", "like", "basically", "actually", "aa", "toh", "etle"]);

export function wordCount(text: string): number {
  return normalizeText(text).split(" ").filter(Boolean).length;
}

export function pointCovered(text: string, point: RubricPoint): boolean {
  return [point.concept, ...point.keywords].some((k) => fuzzyContains(text, k));
}

/** Mother-tongue answers are glossed to English concept words before rubric matching. */
export function coveredPoints(text: string, rubric: readonly RubricPoint[]): { covered: string[]; missing: string[] } {
  const glossed = glossText(text);
  const covered: string[] = [];
  const missing: string[] = [];
  for (const point of rubric) (pointCovered(glossed, point) ? covered : missing).push(point.concept);
  return { covered, missing };
}

export function conceptualAccuracy(text: string, rubric: readonly RubricPoint[]): number {
  if (rubric.length === 0 || !text.trim()) return 0;
  return clampScore((coveredPoints(text, rubric).covered.length / rubric.length) * 100);
}

/** Share of the expected technical terms the student actually used. */
export function technicalVocabulary(text: string, expectedTerms: readonly string[]): number {
  const unique = Array.from(new Set(expectedTerms.map((t) => t.trim()).filter(Boolean)));
  if (unique.length === 0 || !text.trim()) return 0;
  const used = unique.filter((t) => fuzzyContains(text, t)).length;
  const target = Math.min(unique.length, 4);
  return clampScore((Math.min(used, target) / target) * 100);
}

/** Clarity rewards a complete, well-sized answer with few fillers and clean audio. */
export function clarity(text: string, sttConfidence: number): number {
  const words = normalizeText(text).split(" ").filter(Boolean);
  if (words.length === 0) return 0;
  const lengthScore = Math.min(1, words.length / SCORING.idealWordsForClarity);
  const fillerRatio = words.filter((w) => FILLERS.has(w)).length / words.length;
  const fillerScore = Math.max(0, 1 - fillerRatio * 3);
  const shortPenalty = words.length < SCORING.minWordsForClarity ? 0.7 : 1;
  const confidence = Math.min(1, Math.max(0, sttConfidence));
  const raw = (lengthScore * 0.45 + fillerScore * 0.35 + confidence * 0.2) * shortPenalty;
  return clampScore(raw * 100);
}

export function overallScore(scores: Scores): number {
  return clampScore(scores.conceptual_accuracy * 0.5 + scores.technical_vocabulary * 0.25 + scores.clarity * 0.25);
}

export function averageScores(list: readonly Scores[]): Scores {
  if (list.length === 0) return { conceptual_accuracy: 0, technical_vocabulary: 0, clarity: 0 };
  const sum = (key: keyof Scores) => list.reduce((acc, s) => acc + s[key], 0) / list.length;
  return {
    conceptual_accuracy: clampScore(sum("conceptual_accuracy")),
    technical_vocabulary: clampScore(sum("technical_vocabulary")),
    clarity: clampScore(sum("clarity")),
  };
}

export function readinessLevel(overall: number): Scorecard["readiness"] {
  if (overall >= SCORING.readyThreshold) return "ready";
  if (overall >= SCORING.almostReadyThreshold) return "almost";
  return "practice";
}

export function weakestTopic(results: readonly TurnResult[]): string {
  let weakest: TurnResult | null = null;
  for (const r of results) {
    if (!weakest || overallScore(r.scores) < overallScore(weakest.scores)) weakest = r;
  }
  return weakest?.topic ?? "";
}

/** Low-confidence or empty speech is never graded, it is re-recorded instead. */
export function shouldRetry(transcript: string, confidence: number): boolean {
  return !transcript.trim() || confidence < SCORING.minSttConfidence;
}

export function needsFollowUp(accuracy: number, alreadyAsked: boolean, missingCount: number): boolean {
  return !alreadyAsked && missingCount > 0 && accuracy < SCORING.followUpThreshold;
}

/** A follow-up answer can only improve the question's score, never lower it. */
export function mergeScores(first: Scores, followUp: Scores): Scores {
  return {
    conceptual_accuracy: Math.max(first.conceptual_accuracy, Math.round((first.conceptual_accuracy + followUp.conceptual_accuracy * 2) / 3)),
    technical_vocabulary: Math.max(first.technical_vocabulary, followUp.technical_vocabulary),
    clarity: Math.round((first.clarity + followUp.clarity) / 2),
  };
}
