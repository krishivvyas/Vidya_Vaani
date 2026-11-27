import { errorResponse, ok, readJson } from "@/services/api";
import { AppError } from "@/services/errors";
import { startPractice } from "@/services/practice";
import { isSessionId } from "@/utils/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { sessionId?: unknown } | null;
    if (!isSessionId(body?.sessionId)) throw new AppError("bad_request");
    return ok(await startPractice(body.sessionId));
  } catch (error) {
    return errorResponse(error);
  }
}
