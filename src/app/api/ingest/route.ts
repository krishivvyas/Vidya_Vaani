import { errorResponse, ok } from "@/services/api";
import { loadConfig } from "@/services/env";
import { ingestChapter } from "@/services/ingest";
import { parseIngestRequest } from "@/services/ingestRequest";
import { getRuntime } from "@/services/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const chapter = await parseIngestRequest(request, { ocrLangs: loadConfig().ocrLangs });
    return ok(await ingestChapter(chapter, getRuntime()));
  } catch (error) {
    return errorResponse(error);
  }
}
