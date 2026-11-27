/** Shared helpers for route handlers: safe JSON parsing and friendly error responses. */
import { NextResponse } from "next/server";
import { AppError, toErrorBody } from "./errors";

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("bad_request", "Body must be valid JSON");
  }
}

export function errorResponse(error: unknown): NextResponse {
  const { status, body } = toErrorBody(error);
  return NextResponse.json(body, { status });
}

export function ok<T>(body: T): NextResponse {
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
