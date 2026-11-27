/** Turns examiner text into a WAV payload that always starts with 100 ms of silence. */
import { AUDIO } from "@/constants";
import type { LanguageMode } from "@/types/language";
import type { TtsProvider } from "@/types/providers";
import type { AudioPayload } from "@/types/viva";
import { bytesToBase64 } from "@/utils/base64";
import { isValidWav, prependSilence } from "@/utils/wav";
import { runChain } from "./chain";
import { createOfflineTts } from "./providers/tts";

export async function synthesizeSpeech(
  text: string,
  language: LanguageMode,
  providers: readonly TtsProvider[],
  notices: string[],
): Promise<AudioPayload> {
  const chain = providers.some((p) => p.name === "offline") ? providers : [...providers, createOfflineTts()];
  const result = await runChain(
    chain,
    async (provider) => {
      const wav = await provider.synthesize(text, language);
      if (!isValidWav(wav)) throw new Error(`${provider.name} returned invalid WAV`);
      return { wav, offline: provider.name === "offline" };
    },
    notices,
  );
  return {
    base64: bytesToBase64(prependSilence(result.wav, AUDIO.leadingSilenceMs)),
    mime: "audio/wav",
    speakWithBrowser: result.offline,
    text,
  };
}
