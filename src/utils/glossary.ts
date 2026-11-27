/** Offline technical-glossary extraction: seed lexicon hits + frequent content phrases. */
import { LIMITS } from "@/constants";
import { STOPWORDS, TECH_LEXICON } from "@/data/lexicon";

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9'\s-]/g, " ").split(/\s+/).filter(Boolean);
}

function isContentWord(word: string): boolean {
  return word.length >= 4 && !STOPWORDS.has(word) && !/^\d+$/.test(word);
}

/** Count candidate unigrams and bigrams made only of content words. */
export function phraseFrequencies(text: string): Map<string, number> {
  const freq = new Map<string, number>();
  const words = tokens(text);
  words.forEach((word, i) => {
    if (!isContentWord(word)) return;
    freq.set(word, (freq.get(word) ?? 0) + 1);
    const next = words[i + 1];
    if (next && isContentWord(next)) {
      const bigram = `${word} ${next}`;
      freq.set(bigram, (freq.get(bigram) ?? 0) + 1);
    }
  });
  return freq;
}

export function lexiconHits(text: string): string[] {
  const haystack = ` ${tokens(text).join(" ")} `;
  return TECH_LEXICON.filter((term) => haystack.includes(` ${term} `));
}

/** Title-Cased multi-word names ("Round Robin", "Shortest Job First") are strong term signals. */
export function capitalizedPhrases(text: string): string[] {
  const matches = text.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g) ?? [];
  const phrases = matches.map((m) => m.toLowerCase()).filter((m) => !STOPWORDS.has(m.split(" ")[0] ?? ""));
  return Array.from(new Set(phrases));
}

export function extractGlossary(text: string, limit: number = LIMITS.maxGlossaryTerms): string[] {
  if (!text.trim() || limit <= 0) return [];
  const seeded = lexiconHits(text);
  const frequent = Array.from(phraseFrequencies(text).entries())
    .filter(([phrase, count]) => count >= (phrase.includes(" ") ? 2 : 3))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([phrase]) => phrase);
  const merged: string[] = [];
  for (const term of [...seeded, ...capitalizedPhrases(text), ...frequent]) {
    const covered = merged.some((m) => m === term || (m.includes(" ") && m.split(" ").includes(term)));
    if (!covered) merged.push(term);
    if (merged.length >= limit) break;
  }
  return merged;
}
