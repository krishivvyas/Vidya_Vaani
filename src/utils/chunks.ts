/** Chapter chunking and lightweight retrieval so grading stays grounded in the chapter. */
import { LIMITS } from "@/constants";
import { normalizeText } from "./phonetic";

export function splitIntoChunks(text: string, size: number = LIMITS.contextChunkChars): string[] {
  const sentences = text.replace(/\s+/g, " ").split(/(?<=[.!?।])\s+/).filter((s) => s.trim());
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && current.length + sentence.length + 1 > size) {
      chunks.push(current.trim());
      current = "";
    }
    current += `${sentence} `;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function overlap(chunk: string, queryWords: Set<string>): number {
  let hits = 0;
  for (const word of new Set(normalizeText(chunk).split(" "))) if (queryWords.has(word)) hits += 1;
  return hits;
}

/** Return the most relevant chunks for a question (keyword overlap ranking). */
export function retrieveContext(chunks: readonly string[], query: string, k: number = LIMITS.contextChunks): string {
  const queryWords = new Set(normalizeText(query).split(" ").filter((w) => w.length > 3));
  return chunks
    .map((chunk, index) => ({ chunk, index, score: overlap(chunk, queryWords) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, k))
    .sort((a, b) => a.index - b.index)
    .map((c) => c.chunk)
    .join("\n");
}

/** First sentence in the chapter that mentions the term: used for offline hints. */
export function definingSentence(text: string, term: string): string {
  const lower = term.toLowerCase();
  const sentences = text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/);
  return sentences.find((s) => s.toLowerCase().includes(lower))?.trim() ?? "";
}
