/** Building blocks for one viva turn: hear the answer, then grade it. */
import { AUDIO, LIMITS } from "@/constants";
import type { GradeResult, SttResult } from "@/types/providers";
import type { Session, VivaQuestion } from "@/types/viva";
import { base64ToBytes } from "@/utils/base64";
import { retrieveContext } from "@/utils/chunks";
import { correctTranscript, normalizeText } from "@/utils/phonetic";
import { sanitizeLine } from "@/utils/sanitize";
import { isValidWav } from "@/utils/wav";
import { runChain } from "./chain";
import type { Runtime } from "./providers";

export interface HearInput {
  audioBase64: string;
  clientTranscript: string;
  clientConfidence: number | null;
}

const SKIP_WORDS = new Set(["skip", "pass", "next", "agla", "aagal", "pudhe", "adutha", "nahi aata", "khabar nathi"]);

export function isSkipUtterance(transcript: string): boolean {
  const norm = normalizeText(transcript);
  if (!norm || norm.split(" ").length > 4) return false;
  const words = norm.split(" ");
  return Array.from(SKIP_WORDS).some((w) => (w.includes(" ") ? norm.includes(w) : words.includes(w)));
}

/** Speech-to-text with fallback; server STT is skipped when there is no usable audio. */
export async function hear(input: HearInput, session: Session, runtime: Runtime, notices: string[]): Promise<SttResult> {
  const wav = base64ToBytes(input.audioBase64);
  const hasAudio = wav.length >= AUDIO.minSpeechBytes && isValidWav(wav);
  const providers = hasAudio ? runtime.stt : runtime.stt.filter((p) => p.name === "browser");
  const clientTranscript = sanitizeLine(input.clientTranscript, LIMITS.maxTranscriptChars);
  if (providers.length === 0) return { transcript: "", confidence: 0, provider: "none" };
  const result = await runChain(
    providers,
    (p) => p.transcribe({ wav, language: session.language, vocabulary: session.glossary, clientTranscript, clientConfidence: input.clientConfidence }),
    notices,
  ).catch(() => ({ transcript: "", confidence: 0, provider: "none" }));
  const transcript = correctTranscript(sanitizeLine(result.transcript, LIMITS.maxTranscriptChars), session.glossary);
  return { ...result, transcript };
}

/** The follow-up is graded only against the points the student missed first time. */
export function activeQuestion(session: Session): VivaQuestion | null {
  const base = session.questions[session.index];
  if (!base) return null;
  if (!session.pendingFollowUp) return base;
  const firstTry = session.results.find((r) => r.questionId === base.id);
  const missing = new Set(firstTry?.missing ?? []);
  const rubric = base.rubric.filter((r) => missing.has(r.concept));
  return { ...base, text: session.pendingFollowUp, rubric: rubric.length ? rubric : base.rubric };
}

export async function grade(
  session: Session,
  question: VivaQuestion,
  stt: SttResult,
  runtime: Runtime,
  notices: string[],
): Promise<GradeResult> {
  const query = `${question.text} ${question.rubric.map((r) => `${r.concept} ${r.keywords.join(" ")}`).join(" ")}`;
  const input = {
    question: question.text,
    rubric: question.rubric,
    transcript: stt.transcript,
    context: retrieveContext(session.chunks, query),
    glossary: session.glossary,
    language: session.language,
    sttConfidence: stt.confidence,
  };
  return runChain(runtime.llm, (llm) => llm.grade(input), notices);
}
