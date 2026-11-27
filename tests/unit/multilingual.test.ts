import { describe, expect, it } from "vitest";
import { coveredPoints, conceptualAccuracy } from "@/utils/scoring";
import { englishGlosses, glossText, stemMatches } from "@/utils/gloss";
import { normalizeText } from "@/utils/phonetic";
import { POLYMORPHISM_CHAPTER } from "@/data/samples/polymorphism";
import { DEADLOCK_CHAPTER } from "@/data/samples/deadlock";

const polyQ1 = POLYMORPHISM_CHAPTER.questions[0]!.rubric;

describe("answers in the mother tongue earn credit (no AI key)", () => {
  it("the student's real Gujarati answer is no longer scored zero", () => {
    const answer = "પોલિમર્ફિઝમ એટલે એક પ્રકારનું મેથડ છે જેની અંદર આપણે એક કરતાં વધારેનું. સરખું રાખી શકીએ પણ એની અંદર જે આર્ગ્યુમેન્ટ્સ હોય એ અલગ અલગ હોય. જે તે અંકમાં અલગ હોય કે તેનું ટાઇપ અલગ હોય.";
    const { covered } = coveredPoints(answer, polyQ1);
    expect(covered).toContain("one interface or method name for different types");
    expect(conceptualAccuracy(answer, polyQ1)).toBeGreaterThanOrEqual(33);
  });
  it("Hindi and Marathi answers with the same idea also earn credit", () => {
    const hindi = "पॉलीमॉर्फिज़्म मतलब एक ही नाम के कई रूप, method का नाम same रहता है पर arguments के type अलग होते हैं";
    const marathi = "पॉलीमॉर्फिज्म म्हणजे एकाच नावाची अनेक रूपे, method चं नाव सारखं पण arguments चे type वेगळे असतात";
    for (const answer of [hindi, marathi]) {
      const { covered } = coveredPoints(answer, polyQ1);
      expect(covered).toEqual(expect.arrayContaining(["many forms", "one interface or method name for different types"]));
    }
  });
  it("Gujarati deadlock answer maps waiting / resource / circular", () => {
    const answer = "ડેડલોક માં process એકબીજાના સંસાધન માટે રાહ જુએ છે અને ચક્ર બની જાય છે";
    const { covered } = coveredPoints(answer, DEADLOCK_CHAPTER.questions[0]!.rubric);
    expect(covered).toEqual(expect.arrayContaining(["processes blocked waiting for each other's resources", "circular wait"]));
  });
  it("an unrelated answer still earns nothing", () => {
    expect(coveredPoints("મને ખબર નથી, આજે વરસાદ પડે છે", polyQ1).covered).toEqual([]);
    expect(conceptualAccuracy("I like cricket and movies", polyQ1)).toBe(0);
  });
});

describe("glossing internals", () => {
  it("matches stems with short Indic suffixes only", () => {
    expect(stemMatches("prakarnun", "prakar")).toBe(true);
    expect(stemMatches("ankman", "ank")).toBe(true);
    expect(stemMatches("ek", "ek")).toBe(true);
    expect(stemMatches("eknathbhai", "ek")).toBe(false);
    expect(stemMatches("namastejiii", "nam")).toBe(false);
  });
  it("glosses words and multi-word phrases", () => {
    expect(englishGlosses("એક કરતાં વધારેનું")).toContain("many");
    expect(englishGlosses("type alag hoy")).toContain("different");
    expect(glossText("hello")).toBe("hello");
  });
  it("keeps the first syllable vowel when transliterating", () => {
    expect(normalizeText("વધારે")).toBe("vadhare");
    expect(normalizeText("प्रकार")).toBe("prakar");
    expect(normalizeText("डेडलॉक")).toBe("dedlok");
    expect(normalizeText("कम्प्यूटर")).toBe("kampyutar");
  });
});

describe("technical vocabulary in a Gujarati answer", () => {
  it("credits polymorphism / method / arguments spoken in Gujarati script", async () => {
    const { offlineGrade } = await import("@/services/providers/offlineLlm");
    const answer = "પોલિમર્ફિઝમ એટલે એક પ્રકારનું મેથડ છે જેની અંદર આપણે એક કરતાં વધારેનું. સરખું રાખી શકીએ પણ એની અંદર જે આર્ગ્યુમેન્ટ્સ હોય એ અલગ અલગ હોય. જે તે અંકમાં અલગ હોય કે તેનું ટાઇપ અલગ હોય.";
    const q = POLYMORPHISM_CHAPTER.questions[0]!;
    const r = offlineGrade({ question: q.text.en, rubric: q.rubric, transcript: answer, context: POLYMORPHISM_CHAPTER.text, glossary: ["polymorphism", "inheritance"], language: "gu-en", sttConfidence: 0.9 });
    expect(r.scores.technical_vocabulary).toBeGreaterThanOrEqual(50);
    expect(r.scores.conceptual_accuracy).toBeGreaterThanOrEqual(67);
  });
});
