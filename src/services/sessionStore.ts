/** In-memory session store with TTL and a size cap (hidden rubrics never leave the server). */
import { LIMITS } from "@/constants";
import type { Session } from "@/types/viva";

const sessions = new Map<string, Session>();

function evictExpired(now: number): void {
  for (const [id, session] of sessions) {
    if (now - session.createdAt > LIMITS.sessionTtlMs) sessions.delete(id);
  }
}

export function saveSession(session: Session, now: number = Date.now()): void {
  evictExpired(now);
  if (sessions.size >= LIMITS.maxSessions) {
    const oldest = sessions.keys().next().value;
    if (oldest !== undefined) sessions.delete(oldest);
  }
  sessions.set(session.id, session);
}

export function getSession(id: string, now: number = Date.now()): Session | null {
  const session = sessions.get(id);
  if (!session) return null;
  if (now - session.createdAt > LIMITS.sessionTtlMs) {
    sessions.delete(id);
    return null;
  }
  return session;
}

export function clearSessions(): void {
  sessions.clear();
}

export function sessionCount(): number {
  return sessions.size;
}
