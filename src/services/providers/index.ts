/** Provider registry: picks configured providers and always appends a free fallback. */
import type { LlmProvider, ProviderStatus, SttProvider, TtsProvider } from "@/types/providers";
import { type AppConfig, loadConfig } from "../env";
import { createOpenAiLlm } from "./llm";
import { createOfflineLlm } from "./offlineLlm";
import { createBrowserStt, createSarvamStt, createWhisperStt } from "./stt";
import { createOfflineTts, createOpenAiTts, createSarvamTts } from "./tts";

export interface Runtime {
  stt: SttProvider[];
  llm: LlmProvider[];
  tts: TtsProvider[];
  status: ProviderStatus;
}

export function buildRuntime(config: AppConfig): Runtime {
  const stt = [
    createWhisperStt(config.sttApiKey, config.sttBaseUrl, config.sttModel),
    createSarvamStt(config.sarvamApiKey),
    createBrowserStt(),
  ].filter((p) => p.available);
  const llm = [createOpenAiLlm(config.llmApiKey, config.llmBaseUrl, config.llmModel), createOfflineLlm()].filter(
    (p) => p.available,
  );
  const tts = [
    createSarvamTts(config.sarvamApiKey, undefined, { model: config.sarvamTtsModel, speaker: config.sarvamSpeaker }),
    createOpenAiTts({ apiKey: config.ttsApiKey, baseUrl: config.ttsBaseUrl, model: config.ttsModel, voice: config.ttsVoice }),
    createOfflineTts(),
  ].filter((p) => p.available);
  const status: ProviderStatus = {
    stt: { name: stt[0]?.name ?? "browser", keySet: config.sttApiKey.length > 0 || config.sarvamApiKey.length > 0 },
    llm: { name: llm[0]?.name ?? "offline", keySet: config.llmApiKey.length > 0 },
    tts: { name: tts[0]?.name ?? "offline", keySet: config.sarvamApiKey.length > 0 || config.ttsApiKey.length > 0 },
  };
  return { stt, llm, tts, status };
}

let override: Runtime | null = null;
let cached: Runtime | null = null;

/** Test seam: inject mocked providers for contract and end-to-end tests. */
export function setRuntime(runtime: Runtime | null): void {
  override = runtime;
}

export function getRuntime(): Runtime {
  if (override) return override;
  cached ??= buildRuntime(loadConfig());
  return cached;
}
