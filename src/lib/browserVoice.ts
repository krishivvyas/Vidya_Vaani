/** Free on-device TTS used when no cloud TTS key is configured. */

function pickVoice(bcp47: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const order = [bcp47, "hi-IN", "en-IN"];
  for (const lang of order) {
    const voice = voices.find((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
    if (voice) return voice;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
}

export function speakWithBrowserVoice(text: string, bcp47: string): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return Promise.resolve();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(bcp47);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "en-IN";
    utterance.rate = 0.95;
    const done = () => resolve();
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setTimeout(done, Math.min(30000, 2000 + text.length * 90));
  });
}
