import { DEADLOCK_CHAPTER } from "./deadlock";
import { POLYMORPHISM_CHAPTER } from "./polymorphism";
import type { SampleChapter } from "./types";

export const SAMPLE_CHAPTERS: readonly SampleChapter[] = [DEADLOCK_CHAPTER, POLYMORPHISM_CHAPTER];

export function findSample(id: unknown): SampleChapter | undefined {
  return SAMPLE_CHAPTERS.find((s) => s.id === id);
}
