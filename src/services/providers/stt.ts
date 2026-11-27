/** Speech-to-text providers behind one interface: Whisper-compatible, Sarvam, browser captions. */
import { DEFAULT_MODELS, PROVIDER_ENDPOINTS, TIMEOUTS } from "@/constants";
import type { SttInput, SttProvider, SttResult } from "@/types/providers";
import { sanitizeLine } from "@/utils/sanitize";
import { normalizeConfidence } from "@/utils/validate";
import { type FetchLike, requestJson } from "../http";

interface WhisperResponse {
  text?: string;
  segments?: { avg_logprob?: number; no_speech_prob?: number }[];
}

/** exp(mean log-prob) is a calibrated-enough confidence for the 65 % gate. */
export function whisperConfidence(body: WhisperResponse): number {
  const text = body.text?.trim() ?? "";
  const segments = body.segments ?? [];
  if (!text) return 0;
  if (segments.length === 0) return 0.9;
  const mean = segments.reduce((acc, s) => acc + (s.avg_logprob ?? -1), 0) / segments.length;
  const noSpeech = segments.reduce((acc, s) => acc + (s.no_speech_prob ?? 0), 0) / segments.length;
  return Math.max(0, Math.min(1, Math.exp(mean) * (1 - noSpeech * 0.5)));
}

function wavBlob(wav: Uint8Array): Blob {
  return new Blob([new Uint8Array(wav)], { type: "audio/wav" });
}

export function createWhisperStt(apiKey: string, baseUrl: string, model: string, fetchImpl?: FetchLike): SttProvider {
  return {
    name: "whisper",
    available: apiKey.length > 0,
    async transcribe(input: SttInput): Promise<SttResult> {
      const form = new FormData();
      form.append("file", wavBlob(input.wav), "answer.wav");
      form.append("model", model);
      form.append("response_format", "verbose_json");
      form.append("prompt", sanitizeLine(input.vocabulary.join(", "), 400));
      const body = await requestJson<WhisperResponse>(
        `${baseUrl}/audio/transcriptions`,
        { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form },
        { timeoutMs: TIMEOUTS.sttMs, fetchImpl },
      );
      return { transcript: body.text?.trim() ?? "", confidence: whisperConfidence(body), provider: "whisper" };
    },
  };
}

export function createSarvamStt(apiKey: string, fetchImpl?: FetchLike): SttProvider {
  return {
    name: "sarvam",
    available: apiKey.length > 0,
    async transcribe(input: SttInput): Promise<SttResult> {
      const form = new FormData();
      form.append("file", wavBlob(input.wav), "answer.wav");
      form.append("model", DEFAULT_MODELS.sarvamStt);
      form.append("mode", "codemix");
      form.append("language_code", "unknown");
      if (input.vocabulary.length > 0) form.append("keyterms", JSON.stringify(input.vocabulary.slice(0, 20).map((t) => sanitizeLine(t, 60))));
      const body = await requestJson<{ transcript?: string; language_probability?: number }>(
        PROVIDER_ENDPOINTS.sarvamStt,
        { method: "POST", headers: { "api-subscription-key": apiKey }, body: form },
        { timeoutMs: TIMEOUTS.sttMs, fetchImpl },
      );
      const transcript = body.transcript?.trim() ?? "";
      const confidence = transcript ? (normalizeConfidence(body.language_probability) ?? 0.9) : 0;
      return { transcript, confidence, provider: "sarvam" };
    },
  };
}

/**
 * Free fallback: the browser's own speech recognition already produced live captions.
 * Chrome sometimes reports 0 confidence for good final results, so 0/unknown -> 0.8.
 */
export function createBrowserStt(): SttProvider {
  return {
    name: "browser",
    available: true,
    async transcribe(input: SttInput): Promise<SttResult> {
      const transcript = input.clientTranscript.trim();
      if (!transcript) return { transcript: "", confidence: 0, provider: "browser" };
      const reported = input.clientConfidence;
      const confidence = reported === null || reported === 0 ? 0.8 : reported;
      return { transcript, confidence, provider: "browser" };
    },
  };
}
