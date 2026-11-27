/** Typed browser client for the VidyaVaani API with timeouts and friendly errors. */
import { API_ROUTES, TIMEOUTS } from "@/constants";
import type { LanguageMode } from "@/types/language";
import type { ProviderStatus } from "@/types/providers";
import type { AudioPayload, IngestResponse, TurnResponse } from "@/types/viva";

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUTS.clientRequestMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!response.ok || !body) throw new Error(body?.error ?? "Server did not respond. Please retry.");
    return body;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The request took too long. Please retry.");
    throw error instanceof Error ? error : new Error("Network error. Please retry.");
  } finally {
    clearTimeout(timer);
  }
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const vivaApi = {
  health: () => call<{ providers: ProviderStatus }>(API_ROUTES.health, { method: "GET" }),
  ingestSample: (sampleId: string, language: LanguageMode) =>
    call<IngestResponse>(API_ROUTES.ingest, json({ sampleId, language })),
  ingestFile: (file: File, language: LanguageMode) => {
    const form = new FormData();
    form.append("file", file);
    form.append("language", language);
    return call<IngestResponse>(API_ROUTES.ingest, { method: "POST", body: form });
  },
  turn: (body: { sessionToken: string; audioBase64: string; clientTranscript: string; clientConfidence: number | null; command?: "answer" | "skip" }) =>
    call<TurnResponse>(API_ROUTES.turn, json(body)),
  practice: (sessionToken: string) => call<IngestResponse>(API_ROUTES.practice, json({ sessionToken })),
  tts: (text: string, language: LanguageMode) => call<{ audio: AudioPayload }>(API_ROUTES.tts, json({ text, language })),
};
