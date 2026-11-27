/** Phonetic fuzzy matching so accented technical terms still map to the right concept. */
import { SCORING } from "@/constants";
import { transliterateToLatin } from "./transliterate";

const PHONETIC_RULES: [RegExp, string][] = [
  // Indian pronunciation of "-ism": "polimarfijham" / "polymorfizam" -> "...ism"
  [/(?:i|e|a)?(?:z|j|s)h?a?m$/, "ism"],
  [/jh/g, "j"],
  [/ph/g, "f"],
  [/[wv]/g, "v"],
  [/z/g, "j"],
  [/(sh|ss)/g, "s"],
  [/th/g, "t"],
  [/dh/g, "d"],
  [/ck|q|c(?=[aou])/g, "k"],
  [/c(?=[eiy])/g, "s"],
  [/ee|ea|ie|(?<=.)y/g, "i"],
  [/oo|ou/g, "u"],
  [/ae|ai|ay/g, "e"],
  [/([a-z])\1+/g, "$1"],
  [/h(?![aeiou])/g, ""],
];

export function normalizeText(text: string): string {
  return transliterateToLatin(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Collapse spelling/accent variants: "polimorfijam" and "polymorphism" converge. */
export function phoneticKey(word: string): string {
  let key = normalizeText(word).replace(/\s+/g, "");
  for (const [pattern, replacement] of PHONETIC_RULES) key = key.replace(pattern, replacement);
  return key.replace(/(?!^)[aeiou]+/g, (m) => (m.length > 0 ? "a" : m));
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min((prev[j] ?? 0) + 1, (curr[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
    }
    prev = curr;
  }
  return prev[b.length] ?? Math.max(a.length, b.length);
}

export function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  if (longest === 0) return 1;
  return 1 - levenshtein(a, b) / longest;
}

/** True if `term` (possibly multi-word) appears in `text`, exactly or phonetically. */
export function fuzzyContains(text: string, term: string, threshold: number = SCORING.fuzzyMatchThreshold): boolean {
  const haystack = normalizeText(text);
  const needle = normalizeText(term);
  if (!needle) return false;
  if (` ${haystack} `.includes(` ${needle} `)) return true;
  const words = haystack.split(" ").filter(Boolean);
  const size = needle.split(" ").length;
  const target = phoneticKey(needle);
  for (let i = 0; i + size <= words.length; i += 1) {
    const windowKey = phoneticKey(words.slice(i, i + size).join(""));
    if (windowKey.length >= 2 && similarity(windowKey, target) >= threshold) return true;
  }
  return size > 1 && allWordsPresent(words, needle.split(" "), threshold);
}

const FILLER_WORDS = new Set(["a", "an", "the", "of", "or", "and", "for", "to", "in", "is"]);

/** Multi-word terms also match out of order ("type alag" = "different types"), like Indic word order. */
function allWordsPresent(words: readonly string[], needleWords: readonly string[], threshold: number): boolean {
  const content = needleWords.filter((w) => !FILLER_WORDS.has(w));
  if (content.length < 2) return false;
  const keys = words.map(phoneticKey);
  return content.every((w) => {
    const target = phoneticKey(w);
    return keys.some((k) => k === target || (k.length >= 3 && similarity(k, target) >= threshold));
  });
}

export function findTerms(text: string, terms: readonly string[]): string[] {
  return terms.filter((term) => fuzzyContains(text, term));
}

/** Replace phonetically-close words with the canonical glossary spelling. */
export function correctTranscript(text: string, glossary: readonly string[]): string {
  const singleWordTerms = glossary.filter((t) => !t.includes(" ") && t.length >= 4);
  return text
    .split(/(\s+)/)
    .map((token) => {
      if (!token.trim()) return token;
      const key = phoneticKey(token);
      const match = singleWordTerms.find((t) => key.length >= 3 && similarity(key, phoneticKey(t)) >= SCORING.fuzzyMatchThreshold);
      return match ?? token;
    })
    .join("");
}
