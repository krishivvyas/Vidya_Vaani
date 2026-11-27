/** User-facing errors: every failure maps to a friendly message plus a retry path. */
export type AppErrorCode =
  | "bad_request"
  | "unsupported_file"
  | "file_too_large"
  | "empty_text"
  | "ocr_failed"
  | "scanned_pdf"
  | "session_expired"
  | "internal";

const MESSAGES: Record<AppErrorCode, string> = {
  bad_request: "Request was incomplete. Please try again.",
  unsupported_file: "Please upload a PDF, a photo (PNG/JPG) or a .txt file of your chapter.",
  file_too_large: "File is larger than 8 MB. Please upload a single chapter.",
  empty_text: "We could not find readable text in this file. Try a clearer photo or a sample chapter.",
  ocr_failed: "Photo reading (OCR) failed. Try a sharper, well-lit photo, or use a sample chapter.",
  scanned_pdf: "This PDF looks scanned (no text layer). Upload a photo of the page instead, and we will read it with OCR.",
  session_expired: "Your viva session expired. Please start again from setup.",
  internal: "Something went wrong on our side. Please retry.",
};

const STATUS: Record<AppErrorCode, number> = {
  bad_request: 400,
  unsupported_file: 415,
  file_too_large: 413,
  empty_text: 422,
  ocr_failed: 422,
  scanned_pdf: 422,
  session_expired: 404,
  internal: 500,
};

export class AppError extends Error {
  readonly status: number;
  readonly userMessage: string;

  constructor(readonly code: AppErrorCode, detail?: string) {
    super(detail ?? MESSAGES[code]);
    this.name = "AppError";
    this.status = STATUS[code];
    this.userMessage = MESSAGES[code];
  }
}

export function toErrorBody(error: unknown): { status: number; body: { error: string; code: AppErrorCode; retry: boolean } } {
  const appError = error instanceof AppError ? error : new AppError("internal");
  if (!(error instanceof AppError)) console.error("[api] unexpected error:", error);
  return {
    status: appError.status,
    body: { error: appError.userMessage, code: appError.code, retry: appError.code !== "unsupported_file" },
  };
}
