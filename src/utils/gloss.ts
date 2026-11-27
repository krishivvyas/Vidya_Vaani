/** Adds English concept words for mother-tongue words in a transcript ("અલગ" -> "different"). */
import { CONCEPT_LEXICON, PHRASE_GLOSSES } from "@/data/conceptLexicon";
import { normalizeText } from "./phonetic";

interface Entry {
  words: string[];
  english: string;
}

const MAX_SUFFIX = 4;
let entries: Entry[] | null = null;

function buildEntries(): Entry[] {
  const out: Entry[] = [];
  const add = (english: string, variants: readonly string[]) => {
    for (const v of variants) {
      const words = normalizeText(v).split(" ").filter(Boolean);
      if (words.length > 0) out.push({ words, english });
    }
  };
  for (const [english, variants] of Object.entries(CONCEPT_LEXICON)) add(english, variants);
  for (const [english, variants] of Object.entries(PHRASE_GLOSSES)) add(english, variants);
  return out;
}

/** Indic words carry endings (પ્રકાર-નું, અંક-માં): match the stem plus a short suffix. */
export function stemMatches(word: string, stem: string): boolean {
  if (word === stem) return true;
  return stem.length >= 3 && word.startsWith(stem) && word.length - stem.length <= MAX_SUFFIX;
}

function matchesAt(words: readonly string[], index: number, phrase: readonly string[]): boolean {
  return phrase.every((p, k) => {
    const w = words[index + k];
    return w !== undefined && stemMatches(w, p);
  });
}

export function englishGlosses(text: string): string[] {
  entries ??= buildEntries();
  const words = normalizeText(text).split(" ").filter(Boolean);
  const found = new Set<string>();
  for (let i = 0; i < words.length; i += 1) {
    for (const entry of entries) if (matchesAt(words, i, entry.words)) found.add(entry.english);
  }
  return Array.from(found);
}

/** Transcript plus the English meanings of any mother-tongue words in it. */
export function glossText(text: string): string {
  const glosses = englishGlosses(text);
  return glosses.length ? `${text} ${glosses.join(" ")}` : text;
}
