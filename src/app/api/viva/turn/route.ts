import { errorResponse, ok, readJson } from "@/services/api";
import { AppError } from "@/services/errors";
import { handleTurn } from "@/services/viva";
import { turnRequestSchema } from "@/utils/schemas";
import { normalizeConfidence } from "@/utils/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const parsed = turnRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("bad_request");
    const body = parsed.data;
    return ok(
      await handleTurn({
        sessionToken: body.sessionToken,
        audioBase64: body.audioBase64,
        clientTranscript: body.clientTranscript,
        clientConfidence: normalizeConfidence(body.clientConfidence),
        command: body.command,
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
