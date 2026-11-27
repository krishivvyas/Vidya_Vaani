import { describe, expect, it } from "vitest";
import {
  averageScores, clarity, conceptualAccuracy, coveredPoints, mergeScores, needsFollowUp, overallScore,
  readinessLevel, shouldRetry, technicalVocabulary, weakestTopic, wordCount,
} from "@/utils/scoring";
import type { RubricPoint, TurnResult } from "@/types/viva";

const rubric: RubricPoint[] = [
  { concept: "mutual exclusion", keywords: ["non-sharable"] },
  { concept: "hold and wait", keywords: ["holding"] },
  { concept: "no preemption", keywords: ["preemption"] },
  { concept: "circular wait", keywords: ["cycle"] },
];

const result = (topic: string, a: number, v: number, c: number): TurnResult => ({
  questionId: topic, topic, transcript: "", missing: [], skipped: false,
  scores: { conceptual_accuracy: a, technical_vocabulary: v, clarity: c },
});

describe("conceptual accuracy", () => {
  it("is 0 for empty input or empty rubric", () => {
    expect(conceptualAccuracy("", rubric)).toBe(0);
    expect(conceptualAccuracy("   ", rubric)).toBe(0);
    expect(conceptualAccuracy("deadlock", [])).toBe(0);
  });
  it("scores proportionally and is code-mix tolerant", () => {
    const text = "Deadlock ma mutual exclusion hoy che ane process resource holding kare che";
    expect(conceptualAccuracy(text, rubric)).toBe(50);
    expect(coveredPoints(text, rubric).missing).toEqual(["no preemption", "circular wait"]);
  });
  it("is 100 when all points are covered, accents included", () => {
    expect(conceptualAccuracy("mutual exclusion, hold and wait, no preemsion, circular vait", rubric)).toBe(100);
  });
});

describe("technical vocabulary", () => {
  it("handles empty terms and text", () => {
    expect(technicalVocabulary("anything", [])).toBe(0);
    expect(technicalVocabulary("", ["deadlock"])).toBe(0);
  });
  it("caps the target at 4 terms", () => {
    const terms = ["deadlock", "semaphore", "mutex", "process", "thread", "paging"];
    expect(technicalVocabulary("deadlock semaphore mutex process", terms)).toBe(100);
    expect(technicalVocabulary("deadlock semaphore", terms)).toBe(50);
  });
});

describe("clarity", () => {
  it("is 0 for no words", () => expect(clarity("", 0.9)).toBe(0));
  it("penalises very short and filler-heavy answers", () => {
    const fluent = "Deadlock happens when processes hold resources and wait for each other in a cycle so nothing can progress and the system is stuck forever until recovery happens through termination or preemption of resources by the os";
    expect(clarity(fluent, 0.95)).toBeGreaterThan(clarity("umm umm matlab deadlock", 0.95));
  });
  it("clamps confidence outside [0,1]", () => {
    expect(clarity("deadlock is a state", 5)).toBe(clarity("deadlock is a state", 1));
    expect(clarity("deadlock is a state", -1)).toBe(clarity("deadlock is a state", 0));
  });
});

describe("aggregation", () => {
  it("averages and weights scores", () => {
    expect(averageScores([])).toEqual({ conceptual_accuracy: 0, technical_vocabulary: 0, clarity: 0 });
    const avg = averageScores([result("a", 100, 50, 0).scores, result("b", 0, 50, 100).scores]);
    expect(avg).toEqual({ conceptual_accuracy: 50, technical_vocabulary: 50, clarity: 50 });
    expect(overallScore({ conceptual_accuracy: 100, technical_vocabulary: 0, clarity: 0 })).toBe(50);
  });
  it("finds readiness boundaries exactly", () => {
    expect(readinessLevel(75)).toBe("ready");
    expect(readinessLevel(74)).toBe("almost");
    expect(readinessLevel(50)).toBe("almost");
    expect(readinessLevel(49)).toBe("practice");
  });
  it("finds the weakest topic", () => {
    expect(weakestTopic([])).toBe("");
    expect(weakestTopic([result("A", 90, 90, 90), result("B", 10, 20, 30), result("C", 60, 60, 60)])).toBe("B");
  });
});

describe("thresholds", () => {
  it("retries below 65% confidence or empty transcript", () => {
    expect(shouldRetry("", 0.99)).toBe(true);
    expect(shouldRetry("hello", 0.64)).toBe(true);
    expect(shouldRetry("hello", 0.65)).toBe(false);
  });
  it("asks one follow-up only when accuracy < 75 and points are missing", () => {
    expect(needsFollowUp(74, false, 1)).toBe(true);
    expect(needsFollowUp(75, false, 1)).toBe(false);
    expect(needsFollowUp(40, true, 1)).toBe(false);
    expect(needsFollowUp(40, false, 0)).toBe(false);
  });
  it("merging a follow-up never lowers the score", () => {
    const first = { conceptual_accuracy: 50, technical_vocabulary: 60, clarity: 70 };
    expect(mergeScores(first, { conceptual_accuracy: 0, technical_vocabulary: 0, clarity: 50 }).conceptual_accuracy).toBe(50);
    expect(mergeScores(first, { conceptual_accuracy: 100, technical_vocabulary: 80, clarity: 90 })).toEqual({ conceptual_accuracy: 83, technical_vocabulary: 80, clarity: 80 });
  });
  it("counts words", () => expect(wordCount("  Deadlock  ma  che ")).toBe(3));
});
