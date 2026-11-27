/** OCR fallback for photos of textbook pages (tesseract.js, runs locally, no key needed). */
import { TIMEOUTS } from "@/constants";
import { AppError } from "./errors";

export type OcrEngine = (image: Uint8Array, langs: string) => Promise<string>;

export const tesseractEngine: OcrEngine = async (image, langs) => {
  const { createWorker } = await import("tesseract.js");
  const { tmpdir } = await import("node:os");
  const worker = await createWorker(langs, 1, { cachePath: tmpdir() });
  try {
    const result = await worker.recognize(Buffer.from(image));
    return result.data.text;
  } finally {
    await worker.terminate();
  }
};

export async function runOcr(image: Uint8Array, langs: string, engine: OcrEngine = tesseractEngine): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new AppError("ocr_failed", "OCR timed out")), TIMEOUTS.ocrMs);
  });
  try {
    return await Promise.race([engine(image, langs), timeout]);
  } catch (error) {
    console.warn("[ocr] failed:", error instanceof Error ? error.message : error);
    throw new AppError("ocr_failed");
  } finally {
    clearTimeout(timer);
  }
}
