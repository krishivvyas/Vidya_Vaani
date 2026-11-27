import { LIMITS } from "@/constants";
import { errorResponse, ok, readJson } from "@/services/api";
import { AppError } from "@/services/errors";
import { startPractice } from "@/services/practice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { sessionToken?: unknown } | null;
    const token = body?.sessionToken;
    if (typeof token !== "string" || token.length < 29 || token.length > LIMITS.maxTokenChars) throw new AppError("bad_request");
    return ok(await startPractice(token));
  } catch (error) {
    return errorResponse(error);
  }
}
