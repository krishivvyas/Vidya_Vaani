import { describe, expect, it } from "vitest";
import { correctTranscript, findTerms, fuzzyContains, levenshtein, normalizeText, phoneticKey, similarity } from "@/utils/phonetic";
import { hasIndicScript, transliterateToLatin } from "@/utils/transliterate";
import { detectLanguage } from "@/utils/language";

describe("phonetic matching", () => {
  it("computes edit distance and similarity", () => {
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("abc", "")).toBe(3);
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(similarity("", "")).toBe(1);
  });
  it("maps accented spellings to the same key", () => {
    expect(similarity(phoneticKey("polimorfijam"), phoneticKey("polymorphism"))).toBeGreaterThanOrEqual(0.8);
    expect(similarity(phoneticKey("dedlok"), phoneticKey("deadlock"))).toBeGreaterThanOrEqual(0.8);
  });
  it("finds multi-word and accented terms", () => {
    expect(fuzzyContains("aa circular vait condition che", "circular wait")).toBe(true);
    expect(fuzzyContains("semafor use karvo", "semaphore")).toBe(true);
    expect(fuzzyContains("banana", "deadlock")).toBe(false);
    expect(fuzzyContains("anything", "")).toBe(false);
    expect(findTerms("dedlok and mutex", ["deadlock", "mutex", "paging"])).toEqual(["deadlock", "mutex"]);
  });
  it("corrects transcripts towards the glossary", () => {
    expect(correctTranscript("polimorfijam ma  overriding", ["polymorphism", "overriding"])).toBe("polymorphism ma  overriding");
    expect(correctTranscript("hello world", ["polymorphism"])).toBe("hello world");
  });
  it("normalises Indic script to latin", () => {
    expect(hasIndicScript("deadlock")).toBe(false);
    expect(transliterateToLatin("deadlock")).toBe("deadlock");
    expect(normalizeText("डेडलॉक")).toMatch(/^dedlok$/);
    expect(fuzzyContains("ડેડલોક થાય છે", "deadlock")).toBe(true);
    expect(transliterateToLatin("कम्प्यूटर")).toBe("kampyutar");
  });
});

describe("language detection", () => {
  it("handles empty input", () => expect(detectLanguage("  ").primary).toBe("unknown"));
  it("detects romanized code-mixed Gujarati", () => {
    const d = detectLanguage("Deadlock ma process resource mate wait kare che ane kem nathi chalto");
    expect(d.primary).toBe("gu");
    expect(d.codeMixed).toBe(true);
  });
  it("detects Hinglish and script-based Hindi/Gujarati/Tamil", () => {
    expect(detectLanguage("deadlock kya hota hai aur yeh kyun hota hai").primary).toBe("hi");
    expect(detectLanguage("डेडलॉक एक स्थिति है").primary).toBe("hi");
    expect(detectLanguage("ડેડલોક એક સ્થિતિ છે").primary).toBe("gu");
    expect(detectLanguage("டெட்லாக் என்பது").primary).toBe("ta");
  });
  it("detects plain English", () => {
    const d = detectLanguage("The process is waiting for a resource held by another process");
    expect(d.primary).toBe("en");
    expect(d.codeMixed).toBe(false);
  });
});
