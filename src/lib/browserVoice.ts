/** Free on-device TTS used when no cloud TTS key is configured, tuned to sound less robotic. */
import { rankVoice, splitIntoPhrases } from "@/utils/voice";

const VOICE_WAIT_MS = 1500;

/** Browsers load voices asynchronously; without waiting, the first line uses a robotic default. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const ready = synth.getVoices();
  if (ready.length > 0) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, VOICE_WAIT_MS);
  });
}

async function pickVoice(bcp47: string): Promise<SpeechSynthesisVoice | null> {
  const voices = await loadVoices();
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const score = rankVoice({ name: voice.name, lang: voice.lang, localService: voice.localService }, bcp47);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

function speakPhrase(text: string, voice: SpeechSynthesisVoice | null): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "en-IN";
    // Natural/online voices sound best at normal speed; local voices are clearer slightly slower.
    utterance.rate = voice && !voice.localService ? 1 : 0.92;
    utterance.pitch = 1.05;
    const done = () => resolve();
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.speak(utterance);
    setTimeout(done, Math.min(20000, 1500 + text.length * 95));
  });
}

/** Speak phrase by phrase: natural pauses, and avoids Chrome cutting off long utterances. */
export async function speakWithBrowserVoice(text: string, bcp47: string): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  const voice = await pickVoice(bcp47);
  window.speechSynthesis.cancel();
  for (const phrase of splitIntoPhrases(text)) {
    await speakPhrase(phrase, voice);
  }
}
