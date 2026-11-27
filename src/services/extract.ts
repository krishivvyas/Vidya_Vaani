/** File -> chapter text: PDF text layer first, OCR for images, plain text as-is. */
import { LIMITS } from "@/constants";
import { AppError } from "./errors";
import { type OcrEngine, runOcr } from "./ocr";

export interface UploadedFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export type PdfTextReader = (bytes: Uint8Array) => Promise<string>;

export const unpdfReader: PdfTextReader = async (bytes) => {
  const { extractText } = await import("unpdf");
  const { text } = await extractText(new Uint8Array(bytes), { mergePages: true });
  return text;
};

export function detectKind(file: UploadedFile): "pdf" | "image" | "text" | null {
  const name = file.name.toLowerCase();
  const head = String.fromCharCode(...file.bytes.subarray(0, 4));
  if (head === "%PDF" || name.endsWith(".pdf")) return "pdf";
  if (/^image\/(png|jpe?g|webp|bmp)$/.test(file.type) || /\.(png|jpe?g|webp|bmp)$/.test(name)) return "image";
  if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md")) return "text";
  return null;
}

export interface ExtractDeps {
  pdf?: PdfTextReader;
  ocr?: OcrEngine;
  ocrLangs?: string;
}

async function readPdf(bytes: Uint8Array, reader: PdfTextReader): Promise<string> {
  try {
    return await reader(bytes);
  } catch (error) {
    console.warn("[extract] pdf parse failed:", error instanceof Error ? error.message : error);
    throw new AppError("empty_text");
  }
}

export async function extractText(file: UploadedFile, deps: ExtractDeps = {}): Promise<string> {
  if (file.bytes.length === 0) throw new AppError("empty_text");
  if (file.bytes.length > LIMITS.maxUploadBytes) throw new AppError("file_too_large");
  const kind = detectKind(file);
  if (!kind) throw new AppError("unsupported_file");
  let text = "";
  if (kind === "text") text = new TextDecoder().decode(file.bytes);
  if (kind === "image") text = await runOcr(file.bytes, deps.ocrLangs ?? "eng", deps.ocr);
  if (kind === "pdf") {
    text = await readPdf(file.bytes, deps.pdf ?? unpdfReader);
    if (text.replace(/\s/g, "").length < 40) throw new AppError("scanned_pdf");
  }
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length < 40) throw new AppError("empty_text");
  return clean.slice(0, LIMITS.maxChapterChars);
}
