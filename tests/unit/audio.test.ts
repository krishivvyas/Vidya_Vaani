import { describe, expect, it, vi } from "vitest";
import { base64ToBytes, bytesToBase64 } from "@/utils/base64";
import { chimeSamples, encodeWav, float32ToInt16, isValidWav, leadingSilenceMs, parseWav, prependSilence, resample, wavHeader } from "@/utils/wav";
import { concatWavs } from "@/utils/wavConcat";
import { initialVadState, rms, silenceLimitMs, stepVad, type VadState } from "@/utils/vad";

describe("wav", () => {
  it("encodes and parses a 16 kHz mono wav", () => {
    const wav = encodeWav(new Int16Array([1, 2, 3, 4]), 16000);
    expect(isValidWav(wav)).toBe(true);
    expect(parseWav(wav)).toMatchObject({ sampleRate: 16000, channels: 1, bitsPerSample: 16, dataOffset: 44, dataLength: 8 });
  });
  it("rejects garbage and empty data", () => {
    expect(parseWav(new Uint8Array(10))).toBeNull();
    expect(parseWav(new Uint8Array(60))).toBeNull();
    expect(isValidWav(wavHeader(0, 16000))).toBe(false);
  });
  it("skips extra chunks (LIST) before data", () => {
    const base = encodeWav(new Int16Array([5, 6]), 8000);
    const list = new Uint8Array([76, 73, 83, 84, 2, 0, 0, 0, 0, 0]);
    const out = new Uint8Array(base.length + list.length);
    out.set(base.subarray(0, 36));
    out.set(list, 36);
    out.set(base.subarray(36), 36 + list.length);
    expect(parseWav(out)?.dataLength).toBe(4);
  });
  it("prepends exactly 100 ms of silence", () => {
    const wav = encodeWav(chimeSamples(16000), 16000);
    expect(leadingSilenceMs(wav)).toBe(0);
    const padded = prependSilence(wav, 100);
    expect(isValidWav(padded)).toBe(true);
    expect(leadingSilenceMs(padded)).toBe(100);
    expect(prependSilence(new Uint8Array(5), 100).length).toBe(5);
    expect(leadingSilenceMs(new Uint8Array(5))).toBe(0);
  });
  it("converts and resamples pcm", () => {
    expect(Array.from(float32ToInt16(new Float32Array([0, 1, -1, 2])))).toEqual([0, 32767, -32768, 32767]);
    expect(resample(new Float32Array(48), 48000, 16000).length).toBe(16);
    const same = new Float32Array([1]);
    expect(resample(same, 16000, 16000)).toBe(same);
    expect(resample(new Float32Array(0), 48000, 16000).length).toBe(0);
  });
  it("concatenates wavs and ignores invalid parts", () => {
    const a = encodeWav(new Int16Array([1, 2]), 16000);
    const b = encodeWav(new Int16Array([3]), 16000);
    const joined = concatWavs([a, new Uint8Array(3), b]);
    expect(parseWav(joined)?.dataLength).toBe(6);
    expect(concatWavs([]).length).toBe(0);
  });
  it("round-trips base64 and rejects invalid input", () => {
    const bytes = new Uint8Array([0, 255, 10, 20]);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
    expect(base64ToBytes("data:audio/wav;base64,AAE=")).toEqual(new Uint8Array([0, 1]));
    expect(base64ToBytes("not base64 !!").length).toBe(0);
  });
});

describe("vad", () => {
  const run = (levels: number[], frameMs = 100) => {
    let state: VadState = initialVadState;
    const events: string[] = [];
    for (const l of levels) {
      const r = stepVad(state, l, frameMs);
      state = r.state;
      if (r.event !== "none") events.push(r.event);
    }
    return events;
  };
  it("computes rms", () => {
    expect(rms(new Float32Array(0))).toBe(0);
    expect(rms(new Float32Array([0.5, -0.5]))).toBe(0.5);
  });
  it("allows a 4 s thinking pause for short answers, 2.5 s otherwise", () => {
    expect(silenceLimitMs(1000)).toBe(4000);
    expect(silenceLimitMs(5000)).toBe(2500);
    const short = [0.1, ...Array(35).fill(0)];
    expect(run(short)).toEqual(["speech_start"]);
    expect(run([0.1, ...Array(40).fill(0)])).toEqual(["speech_start", "end_of_turn"]);
    expect(run([...Array(40).fill(0.1), ...Array(25).fill(0)])).toEqual(["speech_start", "end_of_turn"]);
  });
  it("nudges once after 8 s of initial silence and caps recording length", () => {
    expect(run(Array(170).fill(0))).toEqual(["nudge"]);
    expect(run(Array(601).fill(0.1)).at(-1)).toBe("max_length");
  });
});

describe("base64 in the browser (no Buffer)", () => {
  it("uses atob/btoa when Buffer is unavailable", () => {
    vi.stubGlobal("Buffer", undefined);
    try {
      const bytes = new Uint8Array([1, 2, 250]);
      expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
