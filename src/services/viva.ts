/** One viva turn: hear -> (retry | skip | grade) -> feedback + next step -> speech. */
import type { GradeResult } from "@/types/providers";
import type { Scores, Session, TurnResponse, TurnStatus } from "@/types/viva";
import { definingSentence } from "@/utils/chunks";
import { announceFollowUp, announceNext, retrySpeech, skipSpeech, toHint } from "@/utils/feedback";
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
  speech: string;
  missing: string[];
  next: string | null;
  scores: Scores | null;
}

async function finish(session: Session, draft: Draft, runtime: Runtime, notices: string[]): Promise<TurnResponse> {
  const complete = session.index >= session.questions.length;
  const scorecard = complete ? buildScorecard(session) : null;
  const speech = scorecard ? `${draft.speech} ${scorecard.summary_speech}` : draft.speech;
  return {
    session_token: sealSession(session),
    status: complete ? "complete" : draft.status,
    transcript: draft.transcript,
    feedback_speech: speech,
    missing_concepts: draft.missing,
    next_question: complete ? null : draft.next,
    scores: draft.scores,
    scorecard,
    question_number: Math.min(session.index + 1, session.questions.length),
    total_questions: session.questions.length,
    audio: await synthesizeSpeech(speech, session.language, runtime.tts, notices),
    notices,
  };
}

function advance(session: Session): string | null {
  session.index += 1;
  session.followUpAsked = false;
  session.pendingFollowUp = null;
  return session.questions[session.index]?.text ?? null;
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
  const speech = next ? `${skipSpeech(session.language, hint)} ${announceNext(session.language, next)}` : skipSpeech(session.language, hint);
  return { status: "skipped", transcript, speech, missing: question?.rubric.map((r) => r.concept) ?? [], next, scores: null };
}

function applyGrade(session: Session, transcript: string, result: GradeResult): Draft {
  const question = session.questions[session.index];
  if (!question) throw new AppError("session_expired");
  const existing = session.results.find((r) => r.questionId === question.id);
  if (existing && session.pendingFollowUp) {
    existing.scores = mergeScores(existing.scores, result.scores);
    existing.missing = result.missing;
  } else {
    session.results.push({ questionId: question.id, topic: question.topic, transcript, scores: result.scores, missing: result.missing, skipped: false });
  }
  const base = { transcript, missing: result.missing, scores: result.scores };
  if (needsFollowUp(result.scores.conceptual_accuracy, session.followUpAsked, result.missing.length) && result.followUp) {
    session.followUpAsked = true;
    session.pendingFollowUp = result.followUp;
    const speech = `${result.feedback} ${announceFollowUp(session.language, result.followUp)}`;
    return { ...base, status: "follow_up", speech, next: result.followUp };
  }
  const next = advance(session);
  const speech = next ? `${result.feedback} ${announceNext(session.language, next)}` : result.feedback;
  return { ...base, status: "graded", speech, next };
}

export async function handleTurn(request: TurnRequest, runtime: Runtime = getRuntime()): Promise<TurnResponse> {
  const session = openSession(request.sessionToken);
  if (!session) throw new AppError("session_expired");
  const notices: string[] = [];
  if (session.index >= session.questions.length) {
    return finish(session, { status: "complete", transcript: "", speech: "", missing: [], next: null, scores: null }, runtime, notices);
  }
  if (request.command === "skip") return finish(session, skip(session, ""), runtime, notices);
  const stt = await hear(request, session, runtime, notices);
  if (isSkipUtterance(stt.transcript)) return finish(session, skip(session, stt.transcript), runtime, notices);
  if (shouldRetry(stt.transcript, stt.confidence)) {
    const retry: Draft = { status: "retry", transcript: stt.transcript, speech: retrySpeech(session.language), missing: [], next: activeQuestion(session)?.text ?? null, scores: null };
    return finish(session, retry, runtime, notices);
  }
  const question = activeQuestion(session);
  if (!question) throw new AppError("session_expired");
  const result = await grade(session, question, stt, runtime, notices);
  return finish(session, applyGrade(session, stt.transcript, result), runtime, notices);
}
