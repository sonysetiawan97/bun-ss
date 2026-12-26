import type { Actor, SessionStore } from "@ss/auth";

export function logout(sessions: SessionStore, { sessionId }: Actor) {
  return sessions.remove(sessionId);
}
