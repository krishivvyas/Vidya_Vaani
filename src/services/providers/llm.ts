/** OpenAI-compatible chat LLM (Groq, OpenAI, Ollama, vLLM, Gemini-compat...). */
import { TIMEOUTS } from "@/constants";
import type { GeneratedQuestion, GradeInput, GradeResult, LlmProvider } from "@/types/providers";
import { sanitizeLine } from "@/utils/sanitize";
import { extractJsonObject, llmGradeSchema, llmQuestionsSchema } from "@/utils/schemas";
import { normalizeScores } from "@/utils/validate";
import { type FetchLike, ProviderError, requestJson } from "../http";
import { gradeMessages, questionMessages } from "./prompts";

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
}

interface ChatConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetchImpl?: FetchLike;
}

async function chat(cfg: ChatConfig, messages: { role: string; content: string }[]): Promise<unknown> {
  const { apiKey, baseUrl, model, fetchImpl } = cfg;
  const body = await requestJson<ChatResponse>(
      `${baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, temperature: 0.2, response_format: { type: "json_object" } }),
      },
      { timeoutMs: TIMEOUTS.llmMs, fetchImpl },
    );
  const parsed = extractJsonObject(body.choices?.[0]?.message?.content ?? "");
  if (parsed === null) throw new ProviderError("LLM returned no JSON object");
  return parsed;
}

export function createOpenAiLlm(apiKey: string, baseUrl: string, model: string, fetchImpl?: FetchLike): LlmProvider {
  const cfg: ChatConfig = { apiKey, baseUrl, model, fetchImpl };
  return {
    name: "openai-compatible",
    available: apiKey.length > 0,
    async grade(input: GradeInput): Promise<GradeResult> {
      const result = llmGradeSchema.safeParse(await chat(cfg, gradeMessages(input)));
      if (!result.success) throw new ProviderError("LLM grade did not match schema");
      const g = result.data;
      return {
        scores: normalizeScores(g.scores),
        covered: g.covered.map((c) => sanitizeLine(c, 120)),
        missing: g.missing.map((m) => sanitizeLine(m, 120)),
        feedback: sanitizeLine(g.feedback_speech, 600),
        followUp: sanitizeLine(g.follow_up_question, 300),
        feedbackSpeech: sanitizeLine(g.feedback_native || g.feedback_speech, 600),
        followUpSpeech: sanitizeLine(g.follow_up_native || g.follow_up_question, 300),
        provider: "llm",
      };
    },
    async generateQuestions({ text, glossary, language }): Promise<GeneratedQuestion[]> {
      const result = llmQuestionsSchema.safeParse(await chat(cfg, questionMessages(text, glossary, language)));
      if (!result.success) throw new ProviderError("LLM questions did not match schema");
      return result.data.questions.slice(0, 3).map((q) => ({
        topic: sanitizeLine(q.topic, 60),
        text: sanitizeLine(q.text, 300),
        rubric: q.rubric.slice(0, 5).map((r) => ({
          concept: sanitizeLine(r.concept, 120),
          keywords: r.keywords.slice(0, 4).map((k) => sanitizeLine(k, 60)),
        })),
      }));
    },
  };
}
