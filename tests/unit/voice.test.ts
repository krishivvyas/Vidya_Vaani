import { describe, expect, it } from "vitest";
import { bestVoice, nativeVoiceLangs, planSpeech, rankVoice, splitIntoPhrases } from "@/utils/voice";
import { both, composeFeedback, phrasesFor, retrySpeech } from "@/utils/feedback";
import { hasIndicScript } from "@/utils/transliterate";

const v = (name: string, lang: string, localService = true) => ({ name, lang, localService });
const edgeVoices = [
  v("Microsoft David - English (United States)", "en-US"),
  v("Microsoft Heera - English (India)", "en-IN"),
  v("Microsoft Neerja Online (Natural) - English (India)", "en-IN", false),
  v("Microsoft Dhwani Online (Natural) - Gujarati (India)", "gu-IN", false),
  v("Microsoft Swara Online (Natural) - Hindi (India)", "hi-IN", false),
  v("Microsoft Kalpana - Hindi (India)", "hi-IN"),
  v("Microsoft Aarohi Online (Natural) - Marathi (India)", "mr-IN", false),
];

describe("voice ranking", () => {
  it("prefers natural voices and earlier languages, rejects others", () => {
    expect(rankVoice(v("Swara Online (Natural)", "hi-IN", false), ["hi-in"])).toBeGreaterThan(rankVoice(v("Kalpana", "hi-IN"), ["hi-in"]));
    expect(rankVoice(v("Anna", "de-DE"), ["hi-in"])).toBe(-1);
    expect(rankVoice(v("Google हिन्दी", "hi_IN"), ["mr-in", "hi-in"])).toBe(110);
    expect(bestVoice([], ["hi-in"])).toBeNull();
    expect(nativeVoiceLangs("mr-IN")).toEqual(["mr-in", "hi-in"]);
    expect(nativeVoiceLangs("gu-IN")).toEqual(["gu-in"]);
  });
});

describe("speech plan per language (Edge with natural voices)", () => {
  it("Gujarati, Hindi and Marathi speak native script with a natural native voice", () => {
    for (const [mode, bcp47, voice] of [["gu-en", "gu-IN", /Dhwani/], ["hi-en", "hi-IN", /Swara/], ["mr-en", "mr-IN", /Aarohi/]] as const) {
      const say = both((variant) => retrySpeech(mode, variant));
      const plan = planSpeech(edgeVoices, bcp47, say.speech, say.display);
      expect(plan.voice?.name).toMatch(voice);
      expect(hasIndicScript(plan.text)).toBe(true);
    }
  });
  it("Marathi uses a Hindi voice when no Marathi voice exists (same Devanagari script)", () => {
    const chrome = [v("Google हिन्दी", "hi-IN", false), v("Google US English", "en-US", false)];
    const plan = planSpeech(chrome, "mr-IN", "छान!", "Chhan!");
    expect(plan.voice?.name).toBe("Google हिन्दी");
    expect(plan.text).toBe("छान!");
  });
  it("Gujarati on Chrome (no Gujarati voice) is read by the Hindi voice in Devanagari", () => {
    const chrome = [v("Google हिन्दी", "hi-IN", false), v("Google US English", "en-US", false)];
    const plan = planSpeech(chrome, "gu-IN", "સરસ! deadlock બરાબર છે.", "Saras! deadlock barabar che.");
    expect(plan.voice?.name).toBe("Google हिन्दी");
    expect(plan.text).toBe("सरस! deadlock बराबर छे.");
  });
  it("falls back to romanized text with an Indian-English voice when no native voice exists", () => {
    const plan = planSpeech([v("Microsoft Heera - English (India)", "en-IN"), v("David", "en-US")], "gu-IN", "સરસ!", "Saras!");
    expect(plan).toEqual({ voice: expect.objectContaining({ lang: "en-IN" }), text: "Saras!" });
    expect(planSpeech([v("Fiona", "en-scotland")], "ta-IN", "Sari", "Sari").voice?.name).toBe("Fiona");
    expect(planSpeech([], "ta-IN", "x", "").text).toBe("x");
  });
});

describe("native-script examiner phrases", () => {
  it("speech variant is native script for gu/hi/mr, romanized for display and Tamil", () => {
    for (const mode of ["gu-en", "hi-en", "mr-en"] as const) {
      expect(hasIndicScript(phrasesFor(mode, "speech").praise)).toBe(true);
      expect(hasIndicScript(phrasesFor(mode).praise)).toBe(false);
    }
    expect(phrasesFor("ta-en", "speech")).toBe(phrasesFor("ta-en"));
    expect(composeFeedback("hi-en", 50, ["a", "b"], ["c"], "hint", "speech")).toMatch(/a और b/);
  });
  it("splits speech into natural phrases, including the danda", () => {
    expect(splitIntoPhrases("Saras! Have ek prashna.")).toEqual(["Saras!", "Have ek prashna."]);
    expect(splitIntoPhrases("छान! बरोबर आहे। पुढे")).toEqual(["छान!", "बरोबर आहे।", "पुढे"]);
    const long = `${"word ".repeat(30)}, ${"more ".repeat(30)}`;
    expect(splitIntoPhrases(long, 100).length).toBe(2);
    expect(splitIntoPhrases("   ")).toEqual([]);
  });
});
