import { describe, expect, it } from "vitest";
import { rankVoice, splitIntoPhrases } from "@/utils/voice";

describe("browser voice selection", () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService });
  it("prefers natural Indian voices over robotic defaults", () => {
    const voices = [
      v("Microsoft David - English (United States)", "en-US"),
      v("Microsoft Heera - English (India)", "en-IN"),
      v("Microsoft Neerja Online (Natural) - English (India)", "en-IN", false),
      v("Microsoft Dhwani Online (Natural) - Gujarati (India)", "gu-IN", false),
    ];
    const best = [...voices].sort((a, b) => rankVoice(b, "gu-IN") - rankVoice(a, "gu-IN"))[0];
    expect(best?.name).toMatch(/Neerja/);
    expect(rankVoice(v("Heera", "en-IN"), "gu-IN")).toBeGreaterThan(rankVoice(v("David", "en-US"), "gu-IN"));
  });
  it("ranks native, Hindi, and unrelated languages", () => {
    expect(rankVoice(v("Google हिन्दी", "hi_IN"), "ta-IN")).toBe(130);
    expect(rankVoice(v("Local Tamil", "ta-IN"), "ta-IN")).toBe(40);
    expect(rankVoice(v("Anna", "de-DE"), "ta-IN")).toBeLessThan(0);
  });
  it("splits speech into natural phrases", () => {
    expect(splitIntoPhrases("Saras! Have ek prashna.")).toEqual(["Saras!", "Have ek prashna."]);
    const long = `${"word ".repeat(30)}, ${"more ".repeat(30)}`;
    expect(splitIntoPhrases(long, 100).length).toBe(2);
    expect(splitIntoPhrases("   ")).toEqual([]);
  });
});
