import { afterEach, describe, expect, it, vi } from "vitest";
import { ingestChapter } from "@/services/ingest";
import { handleTurn } from "@/services/viva";
import { buildScorecard } from "@/services/scorecard";
import { runChain } from "@/services/chain";
import { chapterFromJson, parseIngestRequest } from "@/services/ingestRequest";
import { buildRuntime, type Runtime } from "@/services/providers";
import { createOpenAiTts } from "@/services/providers/tts";
import { loadConfig } from "@/services/env";
import { openSession } from "@/services/sessionToken";
import { activeQuestion } from "@/services/turnSteps";
import { encodeWav, isValidWav } from "@/utils/wav";
import type { LlmProvider } from "@/types/providers";

const offline = (): Runtime => buildRuntime(loadConfig({}));
const text = "Paging is a memory management scheme. Paging divides memory into frames. Virtual memory uses paging tables.";

afterEach(() => vi.restoreAllMocks());

describe("ingest branches", () => {
  it("uses LLM-generated questions when available, offline when the LLM fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const good: LlmProvider = { name: "llm", available: true, grade: vi.fn(), generateQuestions: async () => [{ topic: "Paging", text: "Paging kya hai?", rubric: [{ concept: "frames", keywords: [] }] }] };
    const rt = offline();
    const res = await ingestChapter({ text, title: "Mem", language: "hi-en" }, { ...rt, llm: [good, ...rt.llm] });
    expect(res.questions[0]?.text).toBe("Paging kya hai?");
    const bad: LlmProvider = { ...good, generateQuestions: async () => { throw new Error("down"); } };
    const fallback = await ingestChapter({ text, title: "Mem", language: "hi-en" }, { ...rt, llm: [bad] });
    expect(fallback.notices[0]).toMatch(/unavailable/);
    await expect(ingestChapter({ text: "x y z", title: "", language: "hi-en" }, rt)).rejects.toMatchObject({ code: "empty_text" });
  });
});

describe("viva turn branches", () => {
  it("skips a pending follow-up, survives STT failures and ends with a scorecard", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const rt = offline();
    let token = (await ingestChapter({ text, title: "Mem", language: "gu-en" }, rt)).sessionToken;
    const partial = await handleTurn({ sessionToken: token, audioBase64: "", clientTranscript: "paging", clientConfidence: 0.9, command: "answer" }, rt);
    token = partial.session_token;
    const session = openSession(token);
    if (session?.pendingFollowUp) expect(activeQuestion(session)?.text).toBe(session.pendingFollowUp);
    const skipped = await handleTurn({ sessionToken: token, audioBase64: "", clientTranscript: "", clientConfidence: null, command: "skip" }, rt);
    expect(["skipped", "complete"]).toContain(skipped.status);
    const failing = { ...rt, stt: [{ name: "broken", available: true, transcribe: async () => { throw new Error("x"); } }] };
    const wav = Buffer.from(encodeWav(new Int16Array(4000), 16000)).toString("base64");
    const retry = await handleTurn({ sessionToken: skipped.session_token, audioBase64: wav, clientTranscript: "", clientConfidence: null, command: "answer" }, failing);
    expect(retry.status === "retry" || retry.status === "complete").toBe(true);
    const noStt = await handleTurn({ sessionToken: skipped.session_token, audioBase64: "", clientTranscript: "", clientConfidence: null, command: "answer" }, { ...rt, stt: [] });
    expect(["retry", "complete"]).toContain(noStt.status);
  });
  it("scorecard falls back to the title with no results", () => {
    const card = buildScorecard({ id: "x", language: "ta-en", title: "Mem", glossary: [], chunks: [], questions: [], index: 0, followUpAsked: false, pendingFollowUp: null, results: [], createdAt: 0 });
    expect(card.weakest_topic).toBe("Mem");
    expect(card.readiness).toBe("practice");
  });
  it("activeQuestion handles finished sessions and empty missing lists", () => {
    const q = { id: "q", topic: "t", text: "Q", rubric: [{ concept: "a", keywords: [] }] };
    const base = { id: "x", language: "hi-en" as const, title: "", glossary: [], chunks: [], followUpAsked: true, results: [], createdAt: 0 };
    expect(activeQuestion({ ...base, questions: [q], index: 1, pendingFollowUp: null })).toBeNull();
    expect(activeQuestion({ ...base, questions: [q], index: 0, pendingFollowUp: "F?" })?.rubric).toEqual(q.rubric);
  });
});

describe("misc service branches", () => {
  it("chain logs non-Error failures", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(runChain([{ name: "a" }], async () => { throw "plain"; }, [])).rejects.toBe("plain");
    expect(warn).toHaveBeenCalled();
  });
  it("ingest request parsing edge cases", async () => {
    expect(() => chapterFromJson(null)).toThrow();
    expect(chapterFromJson({ text: "x".repeat(50) }).title).toBe("Chapter");
    const bad = new Request("http://t", { method: "POST", headers: { "content-type": "multipart/form-data; boundary=zz" }, body: "garbage" });
    await expect(parseIngestRequest(bad, {})).rejects.toMatchObject({ code: "bad_request" });
    const notJson = new Request("http://t", { method: "POST", body: "{" });
    await expect(parseIngestRequest(notJson, {})).rejects.toMatchObject({ code: "bad_request" });
  });
  it("OpenAI-compatible TTS returns natural-voice WAV with style instructions", async () => {
    const fetchImpl = vi.fn().mockImplementation(async () => new Response(new Blob([new Uint8Array(encodeWav(new Int16Array([1, 2, 3]), 24000))])));
    const tts = createOpenAiTts({ apiKey: "k", baseUrl: "https://x/v1", model: "m", voice: "coral", fetchImpl });
    expect(isValidWav(await tts.synthesize("Saras!", "gu-en"))).toBe(true);
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body)) as { instructions: string; response_format: string };
    expect(body.response_format).toBe("wav");
    expect(body.instructions).toMatch(/Indian/);
    expect(createOpenAiTts({ apiKey: "", baseUrl: "", model: "", voice: "" }).available).toBe(false);
    expect(buildRuntime(loadConfig({ TTS_API_KEY: "k" })).tts.map((p) => p.name)).toEqual(["openai-tts", "offline"]);
  });
});
