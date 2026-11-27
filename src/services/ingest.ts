/** Chapter -> glossary -> 3 viva questions with hidden rubrics -> stored session. */
import { randomUUID } from "node:crypto";
import { LIMITS, SCORING } from "@/constants";
import type { SampleChapter } from "@/data/samples/types";
import type { LanguageMode } from "@/types/language";
import type { GeneratedQuestion } from "@/types/providers";
import type { IngestResponse, Session, VivaQuestion } from "@/types/viva";
import { splitIntoChunks } from "@/utils/chunks";
import { type Utterance, both, introSpeech } from "@/utils/feedback";
import { extractGlossary } from "@/utils/glossary";
import { generateOfflineQuestions } from "@/utils/offlineQuestions";
import { sanitizeForPrompt, sanitizeLine } from "@/utils/sanitize";
import { runChain } from "./chain";
import { AppError } from "./errors";
import type { Runtime } from "./providers";
import { sealSession } from "./sessionToken";
import { synthesizeSpeech } from "./speech";

export interface ChapterInput {
  text: string;
  title: string;
  language: LanguageMode;
  sample?: SampleChapter;
}

function toQuestions(generated: readonly GeneratedQuestion[]): VivaQuestion[] {
  return generated.slice(0, SCORING.questionsPerSession).map((q) => ({ id: randomUUID(), ...q }));
}

async function generateQuestions(input: ChapterInput, glossary: string[], runtime: Runtime, notices: string[]) {
  if (input.sample) {
    const lang = input.language;
    return input.sample.questions.map((q) => ({ topic: q.topic, text: q.text[lang], speech: q.speech[lang], rubric: q.rubric }));
  }
  const fromProviders = await runChain(
    runtime.llm.filter((llm) => llm.name !== "offline"),
    (llm) => llm.generateQuestions({ text: input.text, glossary, language: input.language }),
    notices,
  ).catch(() => [] as GeneratedQuestion[]);
  if (fromProviders.length > 0) return fromProviders;
  return generateOfflineQuestions(input.text, glossary, input.language, input.title);
}

export function createSession(input: ChapterInput, glossary: string[], questions: VivaQuestion[]): Session {
  return {
    id: randomUUID(),
    language: input.language,
    title: input.title,
    glossary,
    chunks: splitIntoChunks(input.text.slice(0, LIMITS.maxSessionContextChars)),
    questions,
    index: 0,
    followUpAsked: false,
    pendingFollowUp: null,
    results: [],
    createdAt: Date.now(),
  };
}

export async function publicSession(session: Session, runtime: Runtime, notices: string[], intro: Utterance) {
  const audio = await synthesizeSpeech(intro, session.language, runtime.tts, notices);
  const response: IngestResponse = {
    sessionId: session.id,
    sessionToken: sealSession(session),
    title: session.title,
    language: session.language,
    glossary: session.glossary,
    questions: session.questions.map(({ id, topic, text }) => ({ id, topic, text })),
    intro_speech: intro.display,
    audio,
    notices,
  };
  return response;
}

export async function ingestChapter(input: ChapterInput, runtime: Runtime): Promise<IngestResponse> {
  const notices: string[] = [];
  const text = sanitizeForPrompt(input.text, 60000);
  const title = sanitizeLine(input.title, 80) || "Chapter";
  const safeInput = { ...input, text, title };
  const glossary = extractGlossary(text);
  const questions = toQuestions(await generateQuestions(safeInput, glossary, runtime, notices));
  if (questions.length === 0) throw new AppError("empty_text");
  const session = createSession(safeInput, glossary, questions);
  const first = questions[0];
  const intro = both((v) => introSpeech(input.language, questions.length, (v === "speech" ? first?.speech : undefined) ?? first?.text ?? "", v));
  return publicSession(session, runtime, notices, intro);
}
