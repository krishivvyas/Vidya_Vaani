/** "Practice Weak Topic": a fresh mini-viva on the weakest question and its missed points. */
import { randomUUID } from "node:crypto";
import { fillTemplate } from "@/data/phrases";
import type { IngestResponse, Session, TurnResult, VivaQuestion } from "@/types/viva";
import { both, followUpQuestion, phrasesFor } from "@/utils/feedback";
import { overallScore } from "@/utils/scoring";
import { AppError } from "./errors";
import { type Runtime, getRuntime } from "./providers";
import { publicSession } from "./ingest";
import { openSession } from "./sessionToken";

function weakestResult(results: readonly TurnResult[]): TurnResult | null {
  return results.reduce<TurnResult | null>((weak, r) => (!weak || overallScore(r.scores) < overallScore(weak.scores) ? r : weak), null);
}

export function practiceQuestions(session: Session, weak: TurnResult): VivaQuestion[] {
  const original = session.questions.find((q) => q.id === weak.questionId);
  if (!original) return [];
  const missed = original.rubric.filter((r) => weak.missing.includes(r.concept));
  const focused = missed.slice(0, 2).map((point) => ({
    id: randomUUID(),
    topic: original.topic,
    text: followUpQuestion(session.language, point.concept),
    speech: followUpQuestion(session.language, point.concept, "speech"),
    rubric: [point],
  }));
  return [{ ...original, id: randomUUID() }, ...focused];
}

export async function startPractice(sessionToken: string, runtime: Runtime = getRuntime()): Promise<IngestResponse> {
  const previous = openSession(sessionToken);
  if (!previous) throw new AppError("session_expired");
  const weak = weakestResult(previous.results);
  if (!weak) throw new AppError("bad_request", "Finish at least one question first.");
  const questions = practiceQuestions(previous, weak);
  if (questions.length === 0) throw new AppError("bad_request");
  const session: Session = {
    ...previous,
    id: randomUUID(),
    title: `${previous.title} - ${weak.topic}`,
    questions,
    index: 0,
    followUpAsked: false,
    pendingFollowUp: null,
    results: [],
    createdAt: Date.now(),
  };
  const first = questions[0];
  const intro = both((v) =>
    fillTemplate(phrasesFor(session.language, v).practiceIntro, { topic: weak.topic, q: (v === "speech" ? first?.speech : undefined) ?? first?.text ?? "" }),
  );
  return publicSession(session, runtime, [], intro);
}
