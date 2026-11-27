/** Zod schemas: request validation, LLM output validation and the public turn contract. */
import { z } from "zod";
import { LIMITS } from "@/constants";

const score = z.number().min(0).max(100);

export const scoresSchema = z.object({
  conceptual_accuracy: score,
  technical_vocabulary: score,
  clarity: score,
});

export const turnRequestSchema = z.object({
  sessionToken: z.string().min(29).max(LIMITS.maxTokenChars),
  audioBase64: z.string().max(8_000_000).optional().default(""),
  clientTranscript: z.string().max(LIMITS.maxTranscriptChars).optional().default(""),
  clientConfidence: z.number().nullable().optional().default(null),
  command: z.enum(["answer", "skip"]).optional().default("answer"),
});

export const llmGradeSchema = z.object({
  scores: z.object({
    conceptual_accuracy: z.coerce.number(),
    technical_vocabulary: z.coerce.number(),
    clarity: z.coerce.number(),
  }),
  covered: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  feedback_speech: z.string().min(1),
  follow_up_question: z.string().default(""),
  feedback_native: z.string().default(""),
  follow_up_native: z.string().default(""),
});

export const llmQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        topic: z.string().min(1),
        text: z.string().min(5),
        rubric: z.array(z.object({ concept: z.string().min(1), keywords: z.array(z.string()).default([]) })).min(1),
      }),
    )
    .min(1),
});

const audioSchema = z.object({
  base64: z.string().min(1),
  mime: z.literal("audio/wav"),
  speakWithBrowser: z.boolean(),
  text: z.string(),
  displayText: z.string(),
});

export const turnResponseSchema = z.object({
  session_token: z.string().min(29),
  status: z.enum(["graded", "follow_up", "retry", "skipped", "complete"]),
  transcript: z.string(),
  feedback_speech: z.string().min(1),
  missing_concepts: z.array(z.string()),
  next_question: z.string().nullable(),
  scores: scoresSchema.nullable(),
  scorecard: z
    .object({
      scores: scoresSchema,
      overall: score,
      readiness: z.enum(["ready", "almost", "practice"]),
      weakest_topic: z.string(),
      summary_speech: z.string(),
    })
    .nullable(),
  question_number: z.number().int().min(1),
  total_questions: z.number().int().min(1),
  audio: audioSchema,
  notices: z.array(z.string()),
});

/** Extract the first JSON object from an LLM reply (tolerates code fences / chatter). */
export function extractJsonObject(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}
