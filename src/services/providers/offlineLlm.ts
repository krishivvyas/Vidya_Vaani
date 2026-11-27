/** Deterministic rubric grader: the always-available fallback when no LLM key is set. */
import type { GradeInput, GradeResult, LlmProvider } from "@/types/providers";
import { definingSentence } from "@/utils/chunks";
import { composeFeedback, followUpQuestion, toHint } from "@/utils/feedback";
import { generateOfflineQuestions } from "@/utils/offlineQuestions";
import { clarity, coveredPoints, technicalVocabulary } from "@/utils/scoring";
import { clampScore } from "@/utils/validate";

export function expectedTerms(input: GradeInput): string[] {
  const fromRubric = input.rubric.flatMap((r) => [r.concept, ...r.keywords]).filter((t) => t.split(" ").length <= 3);
  const fromGlossary = input.glossary.filter((g) => input.context.toLowerCase().includes(g.toLowerCase()));
  return Array.from(new Set([...fromRubric, ...fromGlossary.slice(0, 6)]));
}

export function offlineGrade(input: GradeInput): GradeResult {
  const { covered, missing } = coveredPoints(input.transcript, input.rubric);
  const accuracy = input.rubric.length ? clampScore((covered.length / input.rubric.length) * 100) : 0;
  const firstMissing = missing[0] ?? "";
  const hint = firstMissing ? toHint(definingSentence(input.context, firstMissing.split(" ")[0] ?? firstMissing)) : "";
  return {
    scores: {
      conceptual_accuracy: accuracy,
      technical_vocabulary: technicalVocabulary(input.transcript, expectedTerms(input)),
      clarity: clarity(input.transcript, input.sttConfidence),
    },
    covered,
    missing,
    feedback: composeFeedback(input.language, accuracy, covered, missing, hint),
    followUp: firstMissing ? followUpQuestion(input.language, firstMissing) : "",
    feedbackSpeech: composeFeedback(input.language, accuracy, covered, missing, hint, "speech"),
    followUpSpeech: firstMissing ? followUpQuestion(input.language, firstMissing, "speech") : "",
    provider: "offline",
  };
}

export function createOfflineLlm(): LlmProvider {
  return {
    name: "offline",
    available: true,
    async grade(input) {
      return offlineGrade(input);
    },
    async generateQuestions({ text, glossary, language }) {
      return generateOfflineQuestions(text, glossary, language, "");
    },
  };
}
