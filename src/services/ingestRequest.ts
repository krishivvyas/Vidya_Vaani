/** Parses the three ingest shapes: uploaded file, sample chapter id, or raw pasted text. */
import { z } from "zod";
import { findSample } from "@/data/samples";
import { toLanguageMode } from "@/utils/validate";
import { AppError } from "./errors";
import { type ExtractDeps, extractText } from "./extract";
import type { ChapterInput } from "./ingest";

const jsonSchema = z.object({
  language: z.string().optional(),
  sampleId: z.string().max(64).optional(),
  text: z.string().max(200_000).optional(),
  title: z.string().max(200).optional(),
});

export async function chapterFromForm(form: FormData, deps: ExtractDeps): Promise<ChapterInput> {
  const language = toLanguageMode(form.get("language"));
  const sample = findSample(form.get("sampleId"));
  if (sample) return { text: sample.text, title: sample.title, language, sample };
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) throw new AppError("bad_request", "No file uploaded");
  const name = "name" in file && typeof file.name === "string" ? file.name : "chapter";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = await extractText({ name, type: file.type, bytes }, deps);
  return { text, title: name.replace(/\.[a-z0-9]+$/i, ""), language };
}

export function chapterFromJson(body: unknown): ChapterInput {
  const parsed = jsonSchema.safeParse(body);
  if (!parsed.success) throw new AppError("bad_request");
  const language = toLanguageMode(parsed.data.language);
  const sample = findSample(parsed.data.sampleId);
  if (sample) return { text: sample.text, title: sample.title, language, sample };
  const text = parsed.data.text?.trim() ?? "";
  if (text.length < 40) throw new AppError("empty_text");
  return { text, title: parsed.data.title ?? "Chapter", language };
}

export async function parseIngestRequest(request: Request, deps: ExtractDeps): Promise<ChapterInput> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => {
      throw new AppError("bad_request", "Invalid form data");
    });
    return chapterFromForm(form, deps);
  }
  return chapterFromJson(await request.json().catch(() => null));
}
