import { errorResponse, ok, readJson } from "@/services/api";
import { AppError } from "@/services/errors";
import { getRuntime } from "@/services/providers";
import { synthesizeSpeech } from "@/services/speech";
import { sanitizeLine } from "@/utils/sanitize";
import { toLanguageMode } from "@/utils/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { text?: unknown; language?: unknown } | null;
    const text = sanitizeLine(body?.text, 600);
    if (!text) throw new AppError("bad_request");
    const notices: string[] = [];
    const audio = await synthesizeSpeech({ display: text, speech: text }, toLanguageMode(body?.language), getRuntime().tts, notices);
    return ok({ audio, notices });
  } catch (error) {
    return errorResponse(error);
  }
}
