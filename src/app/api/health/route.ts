import { ok } from "@/services/api";
import { getRuntime } from "@/services/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return ok({ status: "ok", providers: getRuntime().status });
}
