import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as ingest } from "@/app/api/ingest/route";
import { POST as turn } from "@/app/api/viva/turn/route";
import { POST as practice } from "@/app/api/viva/practice/route";
import { POST as tts } from "@/app/api/tts/route";
import { GET as health } from "@/app/api/health/route";
import { setRuntime } from "@/services/providers";
import { createOfflineLlm } from "@/services/providers/offlineLlm";
import { createBrowserStt } from "@/services/providers/stt";
import type { SttProvider, TtsProvider } from "@/types/providers";
import type { IngestResponse, TurnResponse } from "@/types/viva";
import { base64ToBytes, bytesToBase64 } from "@/utils/base64";
import { turnResponseSchema } from "@/utils/schemas";
import { encodeWav, isValidWav, leadingSilenceMs } from "@/utils/wav";

/** Mock "server" STT: decodes the transcript we planted in the audio's sample count. */
const mockStt: SttProvider = {
  name: "mock-stt",
  available: true,
  async transcribe(input) {
    return input.wav.length > 20000
      ? { transcript: "deadlock ma processes resource mate wait kare che, mutual exclusion, hold and wait, no preemption ane circular wait", confidence: 0.93, provider: "mock" }
      : { transcript: "kshhh deadlock", confidence: 0.31, provider: "mock" };
  },
};
const mockTts: TtsProvider = { name: "mock-tts", available: true, synthesize: async () => encodeWav(new Int16Array(1600).fill(300), 16000) };

const post = (body: unknown) => new Request("http://test/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const audio = (samples: number) => bytesToBase64(encodeWav(new Int16Array(samples).fill(500), 16000));

function checkAudio(payload: { base64: string }) {
  const wav = base64ToBytes(payload.base64);
  expect(wav.length).toBeGreaterThan(44);
  expect(isValidWav(wav)).toBe(true);
  expect(leadingSilenceMs(wav)).toBe(100);
}

async function sendTurn(body: Record<string, unknown>): Promise<TurnResponse> {
  const res = await turn(post(body));
  expect(res.status).toBe(200);
  const data = (await res.json()) as TurnResponse;
  expect(turnResponseSchema.safeParse(data).success).toBe(true);
  checkAudio(data.audio);
  return data;
}

describe("end-to-end viva journey (mocked providers)", () => {
  let session: IngestResponse;
  let token = "";
  beforeAll(() => setRuntime({ stt: [mockStt, createBrowserStt()], llm: [createOfflineLlm()], tts: [mockTts], status: { stt: { name: "mock", keySet: true }, llm: { name: "offline", keySet: false }, tts: { name: "mock", keySet: true } } }));
  afterAll(() => setRuntime(null));

  it("setup: ingests a chapter and speaks question 1", async () => {
    const res = await ingest(post({ sampleId: "os-deadlock", language: "gu-en" }));
    session = (await res.json()) as IngestResponse;
    token = session.sessionToken;
    expect(session.questions).toHaveLength(3);
    expect(session.questions[0]?.text).toBe("Operating system ma deadlock su che, ane teni char conditions samjhavo?");
    expect(JSON.stringify(session)).not.toContain("rubric");
    expect(session.glossary).toContain("deadlock");
    checkAudio(session.audio);
    expect(session.audio.text).toContain("Operating system માં deadlock શું છે");
    expect(session.audio.displayText).toContain("Operating system ma deadlock su che");
  });

  it("(a) clean Gujarati-English answer: positive feedback, next question", async () => {
    const data = await sendTurn({ sessionToken: token, audioBase64: audio(16000) });
    token = data.session_token;
    expect(data.status).toBe("graded");
    expect(data.feedback_speech).toMatch(/^Saras!/);
    expect(data.scores?.conceptual_accuracy).toBe(100);
    expect(data.next_question).toBe(session.questions[1]?.text);
  });

  it("(b) low-confidence noisy audio: retry prompt, no penalty, same question", async () => {
    const data = await sendTurn({ sessionToken: token, audioBase64: audio(4000) });
    expect(data.status).toBe("retry");
    expect(data.feedback_speech).toBe("Awaaz clear nathi aavti, please mic najik rakhine fari bolo.");
    expect(data.audio.text).toBe("અવાજ ક્લિયર નથી આવતો, પ્લીઝ માઇક નજીક રાખીને ફરી બોલો.");
    expect(data.scores).toBeNull();
    expect(data.question_number).toBe(2);
    token = data.session_token;
  });

  it("(c) incomplete answer: exactly one follow-up question", async () => {
    const first = await sendTurn({ sessionToken: token, clientTranscript: "Banker's algorithm safe state check kare che", clientConfidence: 0.9 });
    expect(first.status).toBe("follow_up");
    expect(first.next_question).toMatch(/vishe thodu vadhare samjhavo/);
    expect(first.missing_concepts.length).toBeGreaterThan(0);
    const second = await sendTurn({ sessionToken: first.session_token, clientTranscript: "hmm mane khabar che ke process wait kare che", clientConfidence: 0.9 });
    expect(second.status).toBe("graded");
    expect(second.next_question).toBe(session.questions[2]?.text);
    token = second.session_token;
  });

  it("voice 'skip' on the last question ends with a scorecard", async () => {
    const data = await sendTurn({ sessionToken: token, clientTranscript: "skip", clientConfidence: 0.9 });
    expect(data.status).toBe("complete");
    expect(data.next_question).toBeNull();
    expect(data.scorecard?.weakest_topic).toBe("Deadlock vs starvation");
    expect(data.feedback_speech).toMatch(/readiness \d+ taka/);
    const again = await sendTurn({ sessionToken: data.session_token, clientTranscript: "x", clientConfidence: 0.9 });
    expect(again.status).toBe("complete");
    token = data.session_token;
  });

  it("practice weak topic starts a focused mini-viva", async () => {
    const res = await practice(post({ sessionToken: token }));
    const data = (await res.json()) as IngestResponse;
    expect(res.status).toBe(200);
    expect(data.questions[0]?.text).toBe(session.questions[2]?.text);
    expect(data.intro_speech).toMatch(/Deadlock vs starvation par fari practice/);
  });
});

describe("API edge cases never crash", () => {
  it("rejects bad input with friendly messages", async () => {
    expect((await turn(post({ sessionToken: "bad" }))).status).toBe(400);
    expect((await turn(new Request("http://t", { method: "POST", body: "{oops" }))).status).toBe(400);
    const expired = await turn(post({ sessionToken: "A".repeat(80) }));
    expect(expired.status).toBe(404);
    expect(((await expired.json()) as { error: string }).error).toMatch(/expired/);
    expect((await practice(post({ sessionToken: 5 }))).status).toBe(400);
    expect((await practice(post({ sessionToken: "A".repeat(80) }))).status).toBe(404);
    expect((await ingest(post({ text: "short" }))).status).toBe(422);
    expect((await ingest(post({ language: 5 }))).status).toBe(400);
  });
  it("ingests pasted text and uploaded text files with offline questions", async () => {
    const text = "Paging is a memory management scheme. Paging divides memory into frames. Virtual memory uses paging and the page table maps pages to frames. Segmentation is another scheme. Thrashing happens when paging is excessive.";
    const res = await ingest(post({ text, title: "Memory", language: "hi-en" }));
    expect(res.status).toBe(200);
    const form = new FormData();
    form.append("file", new File([text], "memory.txt", { type: "text/plain" }));
    form.append("language", "mr-en");
    const up = await ingest(new Request("http://t", { method: "POST", body: form }));
    const data = (await up.json()) as IngestResponse;
    expect(data.questions.length).toBeGreaterThan(0);
    expect(data.title).toBe("memory");
  });
  it("rejects unsupported and empty uploads", async () => {
    const form = new FormData();
    form.append("file", new File([new Uint8Array([1, 2, 3])], "x.exe"));
    expect((await ingest(new Request("http://t", { method: "POST", body: form }))).status).toBe(415);
    const empty = new FormData();
    expect((await ingest(new Request("http://t", { method: "POST", body: empty }))).status).toBe(400);
    const sample = new FormData();
    sample.append("sampleId", "oop-polymorphism");
    expect((await ingest(new Request("http://t", { method: "POST", body: sample }))).status).toBe(200);
  });
  it("tts and health endpoints work without keys", async () => {
    setRuntime(null);
    const res = await tts(post({ text: "Namaste", language: "ta-en" }));
    const body = (await res.json()) as { audio: { base64: string } };
    checkAudio(body.audio);
    expect((await tts(post({ text: "" }))).status).toBe(400);
    const h = (await (await health()).json()) as { status: string };
    expect(h.status).toBe("ok");
  });
});

describe("English mode end to end", () => {
  it("runs a turn in plain English", async () => {
    setRuntime(null);
    const res = await ingest(post({ sampleId: "oop-polymorphism", language: "en" }));
    const s = (await res.json()) as IngestResponse;
    expect(s.questions[0]?.text).toBe("What is polymorphism in OOP, and why is it useful?");
    expect(s.intro_speech).toMatch(/^Hello! I am your viva examiner/);
    const t = await sendTurn({ sessionToken: s.sessionToken, clientTranscript: "Polymorphism means many forms, the same method name works for different types, which gives flexibility and reusability.", clientConfidence: 0.9 });
    expect(t.status).toBe("graded");
    expect(t.feedback_speech).toMatch(/^Excellent!/);
  });
});
