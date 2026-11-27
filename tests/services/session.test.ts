import { describe, expect, it, vi } from "vitest";
import { openSession, sealSession, sessionSecret } from "@/services/sessionToken";
import { detectKind, extractText } from "@/services/extract";
import { runOcr } from "@/services/ocr";
import { AppError, toErrorBody } from "@/services/errors";
import { practiceQuestions, startPractice } from "@/services/practice";
import type { Session } from "@/types/viva";

const session: Session = {
  id: "abc", language: "gu-en", title: "T", glossary: ["deadlock"], chunks: ["c"], index: 0, followUpAsked: false,
  pendingFollowUp: null, results: [], createdAt: Date.now(),
  questions: [{ id: "q1", topic: "Topic", text: "Q?", rubric: [{ concept: "a", keywords: [] }, { concept: "b", keywords: [] }, { concept: "c", keywords: [] }] }],
};

describe("sealed session tokens", () => {
  it("round-trips and hides the rubric", () => {
    const token = sealSession(session, "s1");
    expect(token).not.toContain("rubric");
    expect(openSession(token, "s1")?.questions[0]?.rubric).toHaveLength(3);
  });
  it("rejects tampering, wrong secrets, garbage and expiry", () => {
    const token = sealSession(session, "s1");
    expect(openSession(token, "s2")).toBeNull();
    expect(openSession(`${token.slice(0, -2)}AA`, "s1")).toBeNull();
    expect(openSession("short", "s1")).toBeNull();
    expect(openSession(token, "s1", Date.now() + 3 * 60 * 60 * 1000)).toBeNull();
    expect(openSession(sealSession({ ...session, questions: undefined } as unknown as Session, "s1"), "s1")).toBeNull();
  });
  it("picks the secret from env", () => {
    expect(sessionSecret({ SESSION_SECRET: "x" })).toBe("x");
    expect(sessionSecret({ VERCEL_URL: "app.vercel.app" })).toBe("app.vercel.app");
    expect(sessionSecret({})).toHaveLength(64);
  });
});

describe("chapter extraction", () => {
  const long = "Deadlock is a state where every process waits for another process forever.";
  it("detects file kinds", () => {
    expect(detectKind({ name: "a.bin", type: "", bytes: new TextEncoder().encode("%PDF-1.4") })).toBe("pdf");
    expect(detectKind({ name: "a.JPG", type: "", bytes: new Uint8Array(4) })).toBe("image");
    expect(detectKind({ name: "a", type: "image/png", bytes: new Uint8Array(4) })).toBe("image");
    expect(detectKind({ name: "notes.md", type: "", bytes: new Uint8Array(4) })).toBe("text");
    expect(detectKind({ name: "a.exe", type: "", bytes: new Uint8Array(4) })).toBeNull();
  });
  it("reads PDFs, flags scanned PDFs and failing parsers", async () => {
    const pdf = { name: "c.pdf", type: "application/pdf", bytes: new Uint8Array(10) };
    await expect(extractText(pdf, { pdf: async () => long })).resolves.toBe(long);
    await expect(extractText(pdf, { pdf: async () => "  " })).rejects.toMatchObject({ code: "scanned_pdf" });
    await expect(extractText(pdf, { pdf: async () => { throw new Error("bad xref"); } })).rejects.toMatchObject({ code: "empty_text" });
  });
  it("OCRs images and reports OCR failure kindly", async () => {
    const img = { name: "page.png", type: "image/png", bytes: new Uint8Array(10) };
    await expect(extractText(img, { ocr: async () => long })).resolves.toBe(long);
    await expect(extractText(img, { ocr: async () => { throw new Error("wasm"); } })).rejects.toMatchObject({ code: "ocr_failed" });
    await expect(extractText(img, { ocr: async () => "ab" })).rejects.toMatchObject({ code: "empty_text" });
  });
  it("times out stuck OCR", async () => {
    vi.useFakeTimers();
    const pending = runOcr(new Uint8Array(1), "eng", () => new Promise(() => undefined));
    const assertion = expect(pending).rejects.toMatchObject({ code: "ocr_failed" });
    await vi.advanceTimersByTimeAsync(46000);
    await assertion;
    vi.useRealTimers();
  });
  it("rejects empty and oversized files", async () => {
    await expect(extractText({ name: "a.txt", type: "text/plain", bytes: new Uint8Array(0) })).rejects.toMatchObject({ code: "empty_text" });
    await expect(extractText({ name: "a.txt", type: "text/plain", bytes: new Uint8Array(9 * 1024 * 1024) })).rejects.toMatchObject({ code: "file_too_large" });
  });
});

describe("errors and practice", () => {
  it("maps unknown errors to a friendly 500", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(toErrorBody(new Error("db down"))).toMatchObject({ status: 500, body: { code: "internal", retry: true } });
    expect(toErrorBody(new AppError("unsupported_file")).body.retry).toBe(false);
    spy.mockRestore();
  });
  it("builds practice questions from missed points", async () => {
    const weak = { questionId: "q1", topic: "Topic", transcript: "", scores: { conceptual_accuracy: 0, technical_vocabulary: 0, clarity: 0 }, missing: ["a", "b", "c"], skipped: true };
    const qs = practiceQuestions(session, weak);
    expect(qs).toHaveLength(3);
    expect(qs[1]?.rubric).toEqual([{ concept: "a", keywords: [] }]);
    expect(practiceQuestions(session, { ...weak, questionId: "zzz" })).toEqual([]);
    await expect(startPractice(sealSession(session))).rejects.toMatchObject({ code: "bad_request" });
    await expect(startPractice(sealSession({ ...session, results: [{ ...weak, questionId: "zzz" }] }))).rejects.toMatchObject({ code: "bad_request" });
  });
});
