/** Reads provider configuration from environment variables. Every key is optional. */
import { DEFAULT_MODELS, PROVIDER_ENDPOINTS } from "@/constants";

export interface AppConfig {
  llmApiKey: string;
  llmBaseUrl: string;
  llmModel: string;
  sttApiKey: string;
  sttBaseUrl: string;
  sttModel: string;
  sarvamApiKey: string;
  sarvamTtsModel: string;
  sarvamSpeaker: string;
  ttsApiKey: string;
  ttsBaseUrl: string;
  ttsModel: string;
  ttsVoice: string;
  ocrLangs: string;
}

type Env = Record<string, string | undefined>;

function read(env: Env, key: string, fallback = ""): string {
  const value = env[key]?.trim();
  return value && !/^(your|replace|changeme|xxx)/i.test(value) ? value : fallback;
}

export function loadConfig(env: Env = process.env): AppConfig {
  const llmApiKey = read(env, "LLM_API_KEY");
  return {
    llmApiKey,
    llmBaseUrl: read(env, "LLM_BASE_URL", PROVIDER_ENDPOINTS.groqBase).replace(/\/+$/, ""),
    llmModel: read(env, "LLM_MODEL", DEFAULT_MODELS.llm),
    sttApiKey: read(env, "STT_API_KEY", llmApiKey),
    sttBaseUrl: read(env, "STT_BASE_URL", read(env, "LLM_BASE_URL", PROVIDER_ENDPOINTS.groqBase)).replace(/\/+$/, ""),
    sttModel: read(env, "STT_MODEL", DEFAULT_MODELS.stt),
    sarvamApiKey: read(env, "SARVAM_API_KEY"),
    sarvamTtsModel: read(env, "SARVAM_TTS_MODEL", DEFAULT_MODELS.sarvamTts),
    sarvamSpeaker: read(env, "SARVAM_TTS_SPEAKER", DEFAULT_MODELS.sarvamSpeaker),
    ttsApiKey: read(env, "TTS_API_KEY"),
    ttsBaseUrl: read(env, "TTS_BASE_URL", PROVIDER_ENDPOINTS.openAiBase).replace(/\/+$/, ""),
    ttsModel: read(env, "TTS_MODEL", DEFAULT_MODELS.tts),
    ttsVoice: read(env, "TTS_VOICE", DEFAULT_MODELS.ttsVoice),
    ocrLangs: read(env, "OCR_LANGS", "eng"),
  };
}
