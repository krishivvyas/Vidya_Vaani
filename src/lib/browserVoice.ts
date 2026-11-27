/** Free on-device TTS used when no cloud TTS key is configured, tuned to sound less robotic. */
import { planSpeech, splitIntoPhrases } from "@/utils/voice";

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

function speakPhrase(text: string, voice: SpeechSynthesisVoice | null, fallbackLang: string): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? fallbackLang;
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

/**
 * Speaks native-script `speech` with a native voice when the device has one, else the romanized
 * `display` text with an Indian-English voice. Phrase by phrase for natural pauses (and to avoid
 * Chrome cutting off long utterances).
 */
export async function speakWithBrowserVoice(speech: string, display: string, bcp47: string): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !(speech.trim() || display.trim())) return;
  const plan = planSpeech(await loadVoices(), bcp47, speech, display);
  window.speechSynthesis.cancel();
  for (const phrase of splitIntoPhrases(plan.text)) {
    await speakPhrase(phrase, plan.voice, bcp47);
  }
}
