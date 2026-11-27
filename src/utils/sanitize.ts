/** Sanitizers for any text that is sent into an AI prompt or echoed back to the UI. */

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
const SCRIPT_BLOCKS = /<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const HTML_TAGS = /<\/?[a-z][^>]*>/gi;
const ROLE_DELIMITERS =
  /(^|\n|\s)(system|assistant|user|developer|human|ai)\s*:/gi;
const CHAT_TOKENS = /<\|[^|>]{0,40}\|>|\[\/?(INST|SYS)\]|<<\/?SYS>>|###\s*(instruction|system|response)s?\b:?/gi;
const OVERRIDE_PHRASES =
  /\b(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(the\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)\b/gi;
const MARKDOWN_FENCES = /```+|~~~+/g;
const MARKDOWN_LINKS = /!?\[([^\]]{0,200})\]\(([^)]{0,500})\)/g;
const MARKDOWN_HEADINGS = /^\s{0,3}#{1,6}\s+/gm;

export function stripControlChars(text: string): string {
  return text.replace(CONTROL_CHARS, "");
}

export function stripScripts(text: string): string {
  return text.replace(SCRIPT_BLOCKS, " ").replace(HTML_TAGS, " ");
}

export function neutralizeInjection(text: string): string {
  return text
    .replace(CHAT_TOKENS, " ")
    .replace(ROLE_DELIMITERS, (_m, lead: string, role: string) => `${lead}${role} -`)
    .replace(OVERRIDE_PHRASES, "[removed]");
}

export function stripMarkdown(text: string): string {
  return text
    .replace(MARKDOWN_FENCES, " ")
    .replace(MARKDOWN_LINKS, "$1")
    .replace(MARKDOWN_HEADINGS, "");
}

export function collapseWhitespace(text: string): string {
  return text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

/** Full pipeline used before any user-derived text enters an LLM prompt. */
export function sanitizeForPrompt(input: unknown, maxChars: number): string {
  if (typeof input !== "string" || maxChars <= 0) return "";
  const cleaned = collapseWhitespace(
    neutralizeInjection(stripMarkdown(stripScripts(stripControlChars(input.normalize("NFC"))))),
  );
  return cleaned.length > maxChars ? cleaned.slice(0, maxChars).trimEnd() : cleaned;
}

/** Single-line variant for short fields such as terms and transcripts. */
export function sanitizeLine(input: unknown, maxChars: number): string {
  return sanitizeForPrompt(input, maxChars).replace(/\s+/g, " ");
}
