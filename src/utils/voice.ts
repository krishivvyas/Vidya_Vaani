/** Pure helpers for choosing and pacing a browser voice (kept out of the UI for testing). */
import { gujaratiToDevanagariText, hasGujaratiScript, hasIndicScript } from "./transliterate";

export interface VoiceInfo {
  name: string;
  lang: string;
  localService: boolean;
}

export interface SpeechPlan<V extends VoiceInfo> {
  voice: V | null;
  text: string;
}

const NATURAL = /natural|neural|online|google|premium|enhanced/i;
const ROMAN_FALLBACK_LANGS = ["en-in", "hi-in", "en-gb", "en-us"];

function normLang(lang: string): string {
  return lang.replace("_", "-").toLowerCase();
}

/** Languages whose voices can read this mode's native script (Marathi shares Devanagari with Hindi). */
export function nativeVoiceLangs(bcp47: string): string[] {
  const lang = normLang(bcp47);
  return lang === "mr-in" ? [lang, "hi-in"] : [lang];
}

/** -1 = unusable. Earlier languages in `langs` win; natural/online voices beat robotic local ones. */
export function rankVoice(voice: VoiceInfo, langs: readonly string[]): number {
  const index = langs.indexOf(normLang(voice.lang));
  if (index < 0) return -1;
  const natural = NATURAL.test(voice.name) || !voice.localService ? 100 : 0;
  return natural + (langs.length - index) * 10;
}

export function bestVoice<V extends VoiceInfo>(voices: readonly V[], langs: readonly string[]): V | null {
  let best: V | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const score = rankVoice(voice, langs);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Order: native voice + native script; for Gujarati, a Hindi voice reading the Devanagari form;
 * only then the romanized text with an Indian-English voice.
 */
export function planSpeech<V extends VoiceInfo>(voices: readonly V[], bcp47: string, speech: string, display: string): SpeechPlan<V> {
  if (hasIndicScript(speech)) {
    const native = bestVoice(voices, nativeVoiceLangs(bcp47));
    if (native) return { voice: native, text: speech };
    const hindi = hasGujaratiScript(speech) ? bestVoice(voices, ["hi-in"]) : null;
    if (hindi) return { voice: hindi, text: gujaratiToDevanagariText(speech) };
  }
  const fallback = bestVoice(voices, ROMAN_FALLBACK_LANGS) ?? voices.find((v) => normLang(v.lang).startsWith("en")) ?? null;
  return { voice: fallback, text: display || speech };
}

/** Split into sentence/clause sized phrases so the voice pauses naturally between ideas. */
export function splitIntoPhrases(text: string, max = 180): string[] {
  const sentences = text.replace(/\s+/g, " ").split(/(?<=[.!?।])\s+/).filter((s) => s.trim());
  const phrases: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= max) {
      phrases.push(sentence.trim());
      continue;
    }
    let current = "";
    for (const part of sentence.split(/(?<=[,;:])\s+/)) {
      if (current && current.length + part.length > max) {
        phrases.push(current.trim());
        current = "";
      }
      current += `${part} `;
    }
    if (current.trim()) phrases.push(current.trim());
  }
  return phrases;
}
