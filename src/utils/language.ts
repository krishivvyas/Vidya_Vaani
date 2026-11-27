/** Per-utterance language detection that tolerates mid-sentence code-switching. */
import type { LanguageDetection } from "@/types/language";

type NativeCode = "gu" | "hi" | "mr" | "ta";

const ROMAN_MARKERS: Record<NativeCode, readonly string[]> = {
  gu: ["che", "chhe", "su", "shu", "ane", "nathi", "ma", "thi", "tamaro", "kem", "pan", "hoy", "etle", "aapde", "thay"],
  hi: ["hai", "hain", "kya", "nahi", "aur", "mein", "ki", "ka", "ke", "hota", "jab", "toh", "matlab", "yeh", "kyunki"],
  mr: ["aahe", "ahe", "kay", "nahi", "ani", "mhanje", "madhe", "hote", "aste", "tar", "pan", "kara", "zala"],
  ta: ["enna", "irukku", "illa", "adhu", "idhu", "naan", "oru", "pannu", "vandhu", "aana", "romba", "sollunga"],
};

const SCRIPT_RANGES: [NativeCode, RegExp][] = [
  ["gu", /[\u0A80-\u0AFF]/g],
  ["hi", /[\u0900-\u097F]/g],
  ["ta", /[\u0B80-\u0BFF]/g],
];

const ENGLISH_HINTS = new Set([
  "the", "is", "are", "and", "of", "to", "in", "a", "an", "it", "when", "which", "process",
  "resource", "system", "because", "means", "called", "class", "method", "data", "memory",
]);

function scriptCounts(text: string): Partial<Record<NativeCode, number>> {
  const counts: Partial<Record<NativeCode, number>> = {};
  for (const [code, re] of SCRIPT_RANGES) {
    const hits = text.match(re)?.length ?? 0;
    if (hits > 0) counts[code] = hits;
  }
  return counts;
}

function romanCounts(words: string[]): Record<NativeCode, number> {
  const counts: Record<NativeCode, number> = { gu: 0, hi: 0, mr: 0, ta: 0 };
  for (const word of words) {
    for (const code of Object.keys(ROMAN_MARKERS) as NativeCode[]) {
      if (ROMAN_MARKERS[code].includes(word)) counts[code] += 1;
    }
  }
  return counts;
}

function topCode(counts: Partial<Record<NativeCode, number>>): [NativeCode | null, number] {
  let best: NativeCode | null = null;
  let bestCount = 0;
  for (const [code, count] of Object.entries(counts) as [NativeCode, number][]) {
    if (count > bestCount) {
      best = code;
      bestCount = count;
    }
  }
  return [best, bestCount];
}

export function detectLanguage(text: string): LanguageDetection {
  const words = text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  if (words.length === 0) return { primary: "unknown", englishRatio: 0, codeMixed: false };
  const [scriptCode, scriptHits] = topCode(scriptCounts(text));
  const latinWords = words.filter((w) => /^[a-z]+$/.test(w));
  const [romanCode, romanHits] = topCode(romanCounts(latinWords));
  const nativeWords = words.length - latinWords.length + romanHits;
  const englishRatio = Math.max(0, Math.min(1, (words.length - nativeWords) / words.length));
  const native = scriptHits > 0 ? scriptCode : romanCode;
  const englishSeen = latinWords.some((w) => ENGLISH_HINTS.has(w)) || englishRatio > 0.5;
  const nativeShare = nativeWords / words.length;
  const primary = native && nativeShare >= 0.2 ? native : englishSeen ? "en" : native ?? "unknown";
  return { primary, englishRatio: Math.round(englishRatio * 100) / 100, codeMixed: native !== null && englishRatio > 0.1 };
}
