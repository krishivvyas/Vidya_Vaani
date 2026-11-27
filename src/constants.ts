/** Central configuration: endpoints, thresholds, timeouts and storage keys. */

export const API_ROUTES = {
  ingest: "/api/ingest",
  turn: "/api/viva/turn",
  practice: "/api/viva/practice",
  tts: "/api/tts",
  health: "/api/health",
} as const;

export const PROVIDER_ENDPOINTS = {
  openAiBase: "https://api.openai.com/v1",
  groqBase: "https://api.groq.com/openai/v1",
  sarvamStt: "https://api.sarvam.ai/speech-to-text",
  sarvamTts: "https://api.sarvam.ai/text-to-speech",
} as const;

export const AUDIO = {
  sampleRate: 16000,
  channels: 1,
  bitsPerSample: 16,
  leadingSilenceMs: 100,
  maxUploadBytes: 4 * 1024 * 1024,
  minSpeechBytes: 3200,
} as const;

export const VAD = {
  rmsSpeechThreshold: 0.018,
  endOfTurnSilenceMs: 2500,
  thinkingPauseMs: 4000,
  shortAnswerSpeechMs: 3000,
  nudgeSilenceMs: 8000,
  maxRecordingMs: 60000,
} as const;

export const SCORING = {
  minSttConfidence: 0.65,
  followUpThreshold: 75,
  fuzzyMatchThreshold: 0.8,
  minWordsForClarity: 12,
  idealWordsForClarity: 40,
  questionsPerSession: 3,
  readyThreshold: 75,
  almostReadyThreshold: 50,
} as const;

export const TIMEOUTS = {
  sttMs: 15000,
  llmMs: 9000,
  ttsMs: 10000,
  ocrMs: 45000,
  clientRequestMs: 30000,
  maxRetryAfterMs: 2000,
} as const;

export const LIMITS = {
  maxUploadBytes: 8 * 1024 * 1024,
  maxChapterChars: 60000,
  maxSessionContextChars: 24000,
  maxTokenChars: 400000,
  maxPromptChars: 6000,
  maxTranscriptChars: 2000,
  maxGlossaryTerms: 25,
  sessionTtlMs: 2 * 60 * 60 * 1000,
  contextChunkChars: 700,
  contextChunks: 3,
} as const;

export const STORAGE_KEYS = {
  languageMode: "vidyavaani.languageMode",
  autoListen: "vidyavaani.autoListen",
} as const;

export const DEFAULT_MODELS = {
  llm: "llama-3.1-8b-instant",
  stt: "whisper-large-v3-turbo",
  sarvamStt: "saarika:v2.5",
  sarvamTts: "bulbul:v2",
  sarvamSpeaker: "anushka",
  tts: "gpt-4o-mini-tts",
  ttsVoice: "coral",
} as const;
