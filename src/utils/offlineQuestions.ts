/** Template-based question + rubric generation used when no LLM key is configured. */
import { fillTemplate } from "@/data/phrases";
import { STOPWORDS } from "@/data/lexicon";
import type { LanguageMode } from "@/types/language";
import type { GeneratedQuestion } from "@/types/providers";
import { definingSentence } from "./chunks";
import { phrasesFor } from "./feedback";

function keywordsFrom(sentence: string, term: string, max = 4): string[] {
  const termWords = new Set(term.toLowerCase().split(" "));
  const words = sentence.toLowerCase().replace(/[^a-z\s-]/g, " ").split(/\s+/);
  const picked: string[] = [];
  for (const w of words) {
    if (w.length < 5 || STOPWORDS.has(w) || termWords.has(w) || picked.includes(w)) continue;
    picked.push(w);
    if (picked.length >= max) break;
  }
  return picked;
}

function topicFrom(title: string): string {
  const clean = title.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim();
  return clean.length > 0 && clean.length <= 40 ? clean : "aa chapter";
}

export function buildRubric(text: string, term: string): GeneratedQuestion["rubric"] {
  const sentence = definingSentence(text, term);
  const keywords = keywordsFrom(sentence, term);
  const rubric = [{ concept: term, keywords: [] as string[] }];
  if (keywords.length >= 2) {
    rubric.push({ concept: `${keywords[0]} and ${keywords[1]}`, keywords: keywords.slice(0, 2) });
  }
  if (keywords.length >= 4) rubric.push({ concept: keywords.slice(2, 4).join(" and "), keywords: keywords.slice(2, 4) });
  return rubric;
}

export function generateOfflineQuestions(
  text: string,
  glossary: readonly string[],
  language: LanguageMode,
  title: string,
  count = 3,
): GeneratedQuestion[] {
  const topic = topicFrom(title);
  const specific = [...glossary].sort((x, y) => Number(y.includes(" ")) - Number(x.includes(" ")));
  const terms = specific.filter((t) => definingSentence(text, t)).slice(0, count);
  return terms.map((term) => ({
    topic: term,
    text: fillTemplate(phrasesFor(language).question, { term, topic }),
    speech: fillTemplate(phrasesFor(language, "speech").question, { term, topic }),
    rubric: buildRubric(text, term),
  }));
}
