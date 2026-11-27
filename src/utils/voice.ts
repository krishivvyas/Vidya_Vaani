/** Pure helpers for choosing and pacing a browser voice (kept out of the UI for testing). */

export interface VoiceInfo {
  name: string;
  lang: string;
  localService: boolean;
}

const NATURAL = /natural|neural|online|google|premium|enhanced/i;

/**
 * Higher is better. Examiner speech is romanized code-mix ("Deadlock su che?"), which Indian
 * English voices pronounce best; neural/online voices beat robotic local ones by a wide margin.
 */
export function rankVoice(voice: VoiceInfo, bcp47: string): number {
  const lang = voice.lang.replace("_", "-").toLowerCase();
  const target = bcp47.toLowerCase();
  let score = 0;
  if (NATURAL.test(voice.name) || !voice.localService) score += 100;
  if (lang === "en-in") score += 50;
  else if (lang === target) score += 40;
  else if (lang === "hi-in") score += 30;
  else if (lang.startsWith("en")) score += 10;
  else score -= 100;
  return score;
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
