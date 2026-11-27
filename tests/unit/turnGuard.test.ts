import { describe, expect, it } from "vitest";
import { MAX_SILENT_RETRIES, nextRetryState, shouldSendTurn, shouldUploadAudio } from "@/utils/turnGuard";
import { LANGUAGES } from "@/data/languages";
import { PHRASES } from "@/data/phrases";
import { findSample } from "@/data/samples";
import { planSpeech } from "@/utils/voice";
import { both, retrySpeech } from "@/utils/feedback";
import { LANGUAGE_MODES } from "@/utils/validate";

describe("turn guard (no request spam, no ignored answers)", () => {
  const base = { transcript: "", audioBytes: 0, serverSttAvailable: false, command: "answer" as const };
  it("does not send empty answers when only browser captions can transcribe", () => {
    expect(shouldSendTurn(base)).toBe(false);
    expect(shouldSendTurn({ ...base, audioBytes: 5000 })).toBe(false);
    expect(shouldSendTurn({ ...base, transcript: "deadlock" })).toBe(true);
    expect(shouldSendTurn({ ...base, command: "skip" })).toBe(true);
    expect(shouldSendTurn({ ...base, audioBytes: 5000, serverSttAvailable: true })).toBe(true);
    expect(shouldSendTurn({ ...base, serverSttAvailable: true })).toBe(false);
  });
  it("uploads audio only when the server can transcribe it", () => {
    expect(shouldUploadAudio(false, 9000)).toBe(false);
    expect(shouldUploadAudio(true, 0)).toBe(false);
    expect(shouldUploadAudio(true, 9000)).toBe(true);
  });
  it("pauses auto-listen after repeated unheard attempts and resets when heard", () => {
    expect(MAX_SILENT_RETRIES).toBe(2);
    expect(nextRetryState(0, false)).toEqual({ retries: 1, pauseAutoListen: false });
    expect(nextRetryState(1, false)).toEqual({ retries: 2, pauseAutoListen: true });
    expect(nextRetryState(2, true)).toEqual({ retries: 0, pauseAutoListen: false });
  });
});

describe("English mode", () => {
  it("is a full language mode with phrases, samples and an Indian-English voice", () => {
    expect(LANGUAGE_MODES).toContain("en");
    expect(LANGUAGES.en.bcp47).toBe("en-IN");
    expect(PHRASES.en.retry).toMatch(/mic closer/);
    expect(findSample("os-deadlock")?.questions.every((q) => q.text.en.length > 10)).toBe(true);
    const say = both((v) => retrySpeech("en", v));
    expect(say.speech).toBe(say.display);
    const plan = planSpeech([{ name: "Microsoft Neerja Online (Natural) - English (India)", lang: "en-IN", localService: false }], "en-IN", say.speech, say.display);
    expect(plan.voice?.name).toMatch(/Neerja/);
  });
});
