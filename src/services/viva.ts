/** One viva turn: hear -> (retry | skip | grade) -> feedback + next step -> speech. */
import type { GradeResult } from "@/types/providers";
import type { Scores, Session, TurnResponse, TurnStatus, VivaQuestion } from "@/types/viva";
import { definingSentence } from "@/utils/chunks";
import { type Utterance, announceFollowUp, announceNext, both, retrySpeech, skipSpeech, summarySpeech, toHint } from "@/utils/feedback";
import { mergeScores, needsFollowUp, shouldRetry } from "@/utils/scoring";
import { AppError } from "./errors";
import { type Runtime, getRuntime } from "./providers";
import { buildScorecard } from "./scorecard";
import { openSession, sealSession } from "./sessionToken";
import { synthesizeSpeech } from "./speech";
import { type HearInput, activeQuestion, grade, hear, isSkipUtterance } from "./turnSteps";

export interface TurnRequest extends HearInput {
  sessionToken: string;
  command: "answer" | "skip";
}

interface Draft {
  status: TurnStatus;
  transcript: string;
  say: Utterance;
  missing: string[];
  next: string | null;
  scores: Scores | null;
}

const join = (a: Utterance, b: Utterance): Utterance => ({ display: `${a.display} ${b.display}`.trim(), speech: `${a.speech} ${b.speech}`.trim() });
const pick = (q: VivaQuestion | undefined, v: string) => (v === "speech" ? q?.speech : undefined) ?? q?.text ?? "";

async function finish(session: Session, draft: Draft, runtime: Runtime, notices: string[]): Promise<TurnResponse> {
  const complete = session.index >= session.questions.length;
  const scorecard = complete ? buildScorecard(session) : null;
  const say = scorecard ? join(draft.say, both((v) => summarySpeech(session.language, scorecard, v))) : draft.say;
  return {
    session_token: sealSession(session),
    status: complete ? "complete" : draft.status,
    transcript: draft.transcript,
    feedback_speech: say.display,
    missing_concepts: draft.missing,
    next_question: complete ? null : draft.next,
    scores: draft.scores,
    scorecard,
    question_number: Math.min(session.index + 1, session.questions.length),
    total_questions: session.questions.length,
    audio: await synthesizeSpeech(say, session.language, runtime.tts, notices),
    notices,
  };
}

/** Move to the next question and return how to announce it (or null at the end). */
function advance(session: Session): Utterance | null {
  session.index += 1;
  session.followUpAsked = false;
  session.pendingFollowUp = null;
  const next = session.questions[session.index];
  return next ? both((v) => announceNext(session.language, pick(next, v), v)) : null;
}

function skip(session: Session, transcript: string): Draft {
  const question = session.questions[session.index];
  const concept = question?.rubric[0]?.concept ?? question?.topic ?? "";
  const hint = toHint(definingSentence(session.chunks.join(" "), concept.split(" ")[0] ?? concept)) || concept;
  if (question && !session.pendingFollowUp) {
    const zero = { conceptual_accuracy: 0, technical_vocabulary: 0, clarity: 0 };
    session.results.push({ questionId: question.id, topic: question.topic, transcript, scores: zero, missing: question.rubric.map((r) => r.concept), skipped: true });
  }
  const next = advance(session);
  const say = both((v) => skipSpeech(session.language, hint, v));
  const missing = question?.rubric.map((r) => r.concept) ?? [];
  return { status: "skipped", transcript, say: next ? join(say, next) : say, missing, next: session.questions[session.index]?.text ?? null, scores: null };
}

function recordResult(session: Session, question: VivaQuestion, transcript: string, result: GradeResult): void {
  const existing = session.results.find((r) => r.questionId === question.id);
  if (existing && session.pendingFollowUp) {
    existing.scores = mergeScores(existing.scores, result.scores);
    existing.missing = result.missing;
  } else {
    session.results.push({ questionId: question.id, topic: question.topic, transcript, scores: result.scores, missing: result.missing, skipped: false });
  }
}

function applyGrade(session: Session, transcript: string, result: GradeResult): Draft {
  const question = session.questions[session.index];
  if (!question) throw new AppError("session_expired");
  recordResult(session, question, transcript, result);
  const base = { transcript, missing: result.missing, scores: result.scores };
  const feedback = { display: result.feedback, speech: result.feedbackSpeech };
  if (needsFollowUp(result.scores.conceptual_accuracy, session.followUpAsked, result.missing.length) && result.followUp) {
    session.followUpAsked = true;
    session.pendingFollowUp = result.followUp;
    const ask = both((v) => announceFollowUp(session.language, v === "speech" ? result.followUpSpeech : result.followUp, v));
    return { ...base, status: "follow_up", say: join(feedback, ask), next: result.followUp };
  }
  const next = advance(session);
  return { ...base, status: "graded", say: next ? join(feedback, next) : feedback, next: session.questions[session.index]?.text ?? null };
}

export async function handleTurn(request: TurnRequest, runtime: Runtime = getRuntime()): Promise<TurnResponse> {
  const session = openSession(request.sessionToken);
  if (!session) throw new AppError("session_expired");
  const notices: string[] = [];
  const empty: Utterance = { display: "", speech: "" };
  if (session.index >= session.questions.length) {
    return finish(session, { status: "complete", transcript: "", say: empty, missing: [], next: null, scores: null }, runtime, notices);
  }
  if (request.command === "skip") return finish(session, skip(session, ""), runtime, notices);
  const stt = await hear(request, session, runtime, notices);
  if (isSkipUtterance(stt.transcript)) return finish(session, skip(session, stt.transcript), runtime, notices);
  if (shouldRetry(stt.transcript, stt.confidence)) {
    const say = both((v) => retrySpeech(session.language, v));
    const retry: Draft = { status: "retry", transcript: stt.transcript, say, missing: [], next: activeQuestion(session)?.text ?? null, scores: null };
    return finish(session, retry, runtime, notices);
  }
  const question = activeQuestion(session);
  if (!question) throw new AppError("session_expired");
  const result = await grade(session, question, stt, runtime, notices);
  return finish(session, applyGrade(session, stt.transcript, result), runtime, notices);
}
