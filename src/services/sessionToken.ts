/**
 * Stateless sessions (serverless / Vercel friendly): the session, including hidden rubrics,
 * is compressed and sealed with AES-256-GCM, and the client sends the token back each turn.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { LIMITS } from "@/constants";
import type { Session } from "@/types/viva";

const PROCESS_FALLBACK = randomBytes(32).toString("hex");

/** SESSION_SECRET if set; else stable per Vercel deployment; else random per process (Docker). */
export function sessionSecret(env: Record<string, string | undefined> = process.env): string {
  return env.SESSION_SECRET?.trim() || env.VERCEL_URL?.trim() || PROCESS_FALLBACK;
}

function key(secret: string): Buffer {
  return createHash("sha256").update(`vidyavaani:${secret}`).digest();
}

export function sealSession(session: Session, secret: string = sessionSecret()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(secret), iv);
  const body = Buffer.concat([cipher.update(deflateRawSync(JSON.stringify(session))), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

function isSession(value: unknown): value is Session {
  const s = value as Partial<Session> | null;
  return !!s && typeof s.id === "string" && Array.isArray(s.questions) && Array.isArray(s.results) && typeof s.index === "number";
}

/** Returns null for tampered, foreign, malformed or expired tokens. */
export function openSession(token: string, secret: string = sessionSecret(), now: number = Date.now()): Session | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(secret), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const plain = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
    const session: unknown = JSON.parse(inflateRawSync(plain).toString("utf8"));
    if (!isSession(session) || now - session.createdAt > LIMITS.sessionTtlMs) return null;
    return session;
  } catch {
    return null;
  }
}
