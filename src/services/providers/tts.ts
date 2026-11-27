/** Text-to-speech providers: Sarvam Bulbul (Indic voices) and an offline earcon + browser voice. */
import { AUDIO, DEFAULT_MODELS, PROVIDER_ENDPOINTS, TIMEOUTS } from "@/constants";
import { LANGUAGES } from "@/data/languages";
import type { LanguageMode } from "@/types/language";
import type { TtsProvider } from "@/types/providers";
import { base64ToBytes } from "@/utils/base64";
import { concatWavs } from "@/utils/wavConcat";
import { chimeSamples, encodeWav } from "@/utils/wav";
import { type FetchLike, ProviderError, requestJson, requestWithRetry } from "../http";

const SARVAM_MAX_CHARS = 2000;

/** Split long feedback at sentence boundaries to respect per-request TTS limits. */
export function splitForTts(text: string, max = SARVAM_MAX_CHARS): string[] {
  const sentences = text.split(/(?<=[.!?।])\s+/).filter((s) => s.trim());
  const parts: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    const piece = sentence.length > max ? sentence.slice(0, max) : sentence;
    if (current && current.length + piece.length + 1 > max) {
      parts.push(current.trim());
      current = "";
    }
    current += `${piece} `;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export interface SarvamVoice {
  model: string;
  speaker: string;
}

const DEFAULT_SARVAM_VOICE: SarvamVoice = { model: DEFAULT_MODELS.sarvamTts, speaker: DEFAULT_MODELS.sarvamSpeaker };

/** Sarvam Bulbul (docs.sarvam.ai, checked Nov 2026): `text` + `language_code`, WAV in `audios[]`. */
export function createSarvamTts(apiKey: string, fetchImpl?: FetchLike, voice: SarvamVoice = DEFAULT_SARVAM_VOICE): TtsProvider {
  async function one(text: string, language: LanguageMode): Promise<Uint8Array> {
    const body = await requestJson<{ audios?: string[] }>(
      PROVIDER_ENDPOINTS.sarvamTts,
      {
        method: "POST",
        headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          language_code: LANGUAGES[language].bcp47,
          speaker: voice.speaker,
          model: voice.model,
          speech_sample_rate: AUDIO.sampleRate,
          output_audio_codec: "wav",
        }),
      },
      { timeoutMs: TIMEOUTS.ttsMs, fetchImpl },
    );
    const audio = body.audios?.[0];
    if (!audio) throw new ProviderError("Sarvam TTS returned no audio");
    return base64ToBytes(audio);
  }
  return {
    name: "sarvam",
    available: apiKey.length > 0,
    async synthesize(text, language) {
      const parts = await Promise.all(splitForTts(text).map((p) => one(p, language)));
      return concatWavs(parts);
    },
  };
}

export interface OpenAiTtsConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  voice: string;
  fetchImpl?: FetchLike;
}

const VOICE_STYLE =
  "Speak as a warm, encouraging Indian college examiner with a natural Indian accent. The text mixes English technical terms with romanized Gujarati, Hindi, Marathi or Tamil: pronounce those words the Indian way, at a calm, friendly pace.";

/** Natural neural voice via any OpenAI-compatible /audio/speech endpoint (optional). */
export function createOpenAiTts(cfg: OpenAiTtsConfig): TtsProvider {
  return {
    name: "openai-tts",
    available: cfg.apiKey.length > 0,
    async synthesize(text) {
      const response = await requestWithRetry(
        `${cfg.baseUrl}/audio/speech`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: cfg.model, voice: cfg.voice, input: text, instructions: VOICE_STYLE, response_format: "wav" }),
        },
        { timeoutMs: TIMEOUTS.ttsMs, fetchImpl: cfg.fetchImpl },
      );
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}

/** Always-available fallback: a short chime; the browser then speaks the text itself. */
export function createOfflineTts(): TtsProvider {
  return {
    name: "offline",
    available: true,
    async synthesize() {
      return encodeWav(chimeSamples(AUDIO.sampleRate), AUDIO.sampleRate);
    },
  };
}
