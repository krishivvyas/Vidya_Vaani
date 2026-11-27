import type { Scorecard, Session } from "@/types/viva";
import { summarySpeech } from "@/utils/feedback";
import { averageScores, overallScore, readinessLevel, weakestTopic } from "@/utils/scoring";

export function buildScorecard(session: Session): Scorecard {
  const scores = averageScores(session.results.map((r) => r.scores));
  const overall = overallScore(scores);
  const base = {
    scores,
    overall,
    readiness: readinessLevel(overall),
    weakest_topic: weakestTopic(session.results) || session.title,
  };
  return { ...base, summary_speech: summarySpeech(session.language, base) };
}
