import { describe, expect, it } from "vitest";
import { definingSentence, retrieveContext, splitIntoChunks } from "@/utils/chunks";
import { extractGlossary, lexiconHits, phraseFrequencies } from "@/utils/glossary";
import { announceFollowUp, announceNext, composeFeedback, introSpeech, nudgeSpeech, retrySpeech, skipSpeech, summarySpeech, toHint } from "@/utils/feedback";
import { buildRubric, generateOfflineQuestions } from "@/utils/offlineQuestions";
import { DEADLOCK_CHAPTER } from "@/data/samples/deadlock";
import { findSample } from "@/data/samples";
import { fillTemplate } from "@/data/phrases";

const text = DEADLOCK_CHAPTER.text;

describe("glossary", () => {
  it("extracts technical terms from a chapter", () => {
    const g = extractGlossary(text);
    expect(g).toEqual(expect.arrayContaining(["deadlock", "mutual exclusion", "hold and wait", "circular wait", "starvation"]));
    expect(g.length).toBeLessThanOrEqual(25);
  });
  it("handles empty input and limits", () => {
    expect(extractGlossary("")).toEqual([]);
    expect(extractGlossary(text, 0)).toEqual([]);
    expect(extractGlossary(text, 2)).toHaveLength(2);
  });
  it("counts phrases and lexicon hits", () => {
    expect(phraseFrequencies("cache memory cache memory").get("cache memory")).toBe(2);
    expect(lexiconHits("a stack and a queue")).toEqual(["stack", "queue"]);
  });
});

describe("chunks and retrieval", () => {
  it("splits and retrieves the relevant chunk", () => {
    const chunks = splitIntoChunks(text, 300);
    expect(chunks.length).toBeGreaterThan(3);
    expect(retrieveContext(chunks, "Banker's algorithm safe state", 1)).toMatch(/Banker/);
    expect(retrieveContext(chunks, "x", 0)).toBe("");
    expect(splitIntoChunks("")).toEqual([]);
  });
  it("finds defining sentences", () => {
    expect(definingSentence(text, "starvation")).toMatch(/^Starvation is different/);
    expect(definingSentence(text, "quantum")).toBe("");
  });
});

describe("examiner speech", () => {
  it("praises, explains missing points and handles no coverage", () => {
    expect(composeFeedback("gu-en", 80, ["mutual exclusion"], [], "")).toMatch(/Saras/);
    const partial = composeFeedback("hi-en", 50, ["a", "b", "c"], ["x", "y"], "hint here");
    expect(partial).toMatch(/a aur b/);
    expect(partial).toMatch(/x aur y/);
    expect(composeFeedback("mr-en", 0, [], ["x"], "")).toMatch(/harkat/);
  });
  it("fills every template in every language", () => {
    for (const lang of ["gu-en", "hi-en", "mr-en", "ta-en"] as const) {
      expect(introSpeech(lang, 3, "Q?")).toContain("Q?");
      expect(announceNext(lang, "Q2")).toContain("Q2");
      expect(announceFollowUp(lang, "F")).toContain("F");
      expect(skipSpeech(lang, "H")).toContain("H");
      expect(retrySpeech(lang).length).toBeGreaterThan(10);
      expect(nudgeSpeech(lang)).toMatch(/skip/);
      expect(summarySpeech(lang, { scores: { conceptual_accuracy: 1, technical_vocabulary: 1, clarity: 1 }, overall: 61, readiness: "almost", weakest_topic: "Paging" })).toMatch(/61.*Paging/);
    }
    expect(retrySpeech("gu-en")).toBe("Awaaz clear nathi aavti, please mic najik rakhine fari bolo.");
    expect(nudgeSpeech("hi-en")).toBe("Jitna yaad hai utna bolo, ya 'skip' kaho.");
    expect(fillTemplate("{a} {missing}", { a: 1 })).toBe("1");
  });
  it("shortens hints", () => {
    expect(toHint("short")).toBe("short");
    expect(toHint("word ".repeat(80)).endsWith("...")).toBe(true);
  });
});

describe("offline question generation", () => {
  it("builds 3 code-mixed questions with rubrics", () => {
    const qs = generateOfflineQuestions(text, extractGlossary(text), "gu-en", "os_notes.pdf");
    expect(qs).toHaveLength(3);
    expect(qs[0]?.text).toMatch(/os notes ma .* su che/);
    expect(qs[0]?.rubric.length).toBeGreaterThanOrEqual(1);
    expect(generateOfflineQuestions(text, ["deadlock"], "ta-en", "x".repeat(60))[0]?.text).toMatch(/aa chapter/);
  });
  it("builds rubric from the defining sentence", () => {
    expect(buildRubric(text, "deadlock").length).toBeGreaterThanOrEqual(2);
    expect(buildRubric("nothing here", "deadlock")).toEqual([{ concept: "deadlock", keywords: [] }]);
  });
  it("finds samples", () => {
    expect(findSample("os-deadlock")?.questions).toHaveLength(3);
    expect(findSample("nope")).toBeUndefined();
  });
});

describe("capitalized phrases", () => {
  it("finds named algorithms", async () => {
    const { capitalizedPhrases } = await import("@/utils/glossary");
    expect(capitalizedPhrases("Round Robin is fair. Shortest Job First is optimal. The End")).toEqual(["round robin", "shortest job first"]);
  });
});
