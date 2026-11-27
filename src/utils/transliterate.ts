/**
 * Minimal Devanagari / Gujarati -> Latin transliteration so that technical terms spoken
 * in English but written by STT in Indic script ("डेडलॉक", "ડેડલોક") can be matched.
 */

const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j",
  "झ": "jh", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t",
  "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "f", "ब": "b", "भ": "bh",
  "म": "m", "य": "y", "र": "r", "ल": "l", "ळ": "l", "व": "v", "श": "sh", "ष": "sh",
  "स": "s", "ह": "h", "ड़": "d", "ढ़": "dh", "ज़": "z", "फ़": "f",
};

const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai",
  "ओ": "o", "औ": "au", "ऋ": "ri", "ऍ": "e", "ऑ": "o",
};

const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o",
  "ौ": "au", "ृ": "ri", "ॅ": "e", "ॉ": "o", "ं": "n", "ँ": "n", "ः": "h",
};

const VIRAMA = "्";
const NUKTA = "़";
const GUJARATI_OFFSET = 0x0a80 - 0x0900;

/** Map a Gujarati code point onto its Devanagari twin (the blocks are parallel). */
function gujaratiToDevanagari(ch: string): string {
  const code = ch.codePointAt(0) ?? 0;
  if (code >= 0x0a80 && code <= 0x0aff) return String.fromCodePoint(code - GUJARATI_OFFSET);
  return ch;
}

/**
 * Inherent "a" is kept unless a mark follows or schwa deletion applies (C a C+matra).
 * Schwa is never deleted in a word's first syllable: वधारे -> "vadhare", not "vdhare".
 */
function transliterateChar(ch: string, next: string, afterNext: string, wordInitial: boolean): { out: string; inherentA: boolean } {
  const consonant = CONSONANTS[ch];
  if (consonant !== undefined) {
    const nextIsMark = next === VIRAMA || next in MATRAS || next === NUKTA;
    const schwaDeleted = !wordInitial && next in CONSONANTS && afterNext in MATRAS;
    return { out: consonant, inherentA: !nextIsMark && !schwaDeleted };
  }
  return { out: VOWELS[ch] ?? MATRAS[ch] ?? (ch === VIRAMA || ch === NUKTA ? "" : ch), inherentA: false };
}

/**
 * Gujarati -> Devanagari (parallel Unicode blocks). Lets a Hindi voice read Gujarati with Indian
 * pronunciation on devices that have no Gujarati voice (e.g. desktop Chrome).
 */
export function gujaratiToDevanagariText(text: string): string {
  return Array.from(text, gujaratiToDevanagari).join("");
}

export function hasGujaratiScript(text: string): boolean {
  return /[\u0A80-\u0AFF]/.test(text);
}

export function hasIndicScript(text: string): boolean {
  return /[\u0900-\u097F\u0A80-\u0AFF]/.test(text);
}

export function transliterateToLatin(text: string): string {
  if (!hasIndicScript(text)) return text;
  const chars = Array.from(text, gujaratiToDevanagari);
  const isIndic = (c: string) => /[\u0900-\u097F]/.test(c);
  let out = "";
  let vowelInWord = false;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i] ?? "";
    const next = chars[i + 1] ?? "";
    if (!isIndic(ch)) vowelInWord = false;
    const { out: piece, inherentA } = transliterateChar(ch, next, chars[i + 2] ?? "", !vowelInWord);
    const addA = inherentA && isIndic(next);
    if (addA || ch in VOWELS || ch in MATRAS) vowelInWord = true;
    out += piece + (addA ? "a" : "");
  }
  return out;
}
