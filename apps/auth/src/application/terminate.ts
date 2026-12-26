import type { Actor, SessionStore } from "@ss/auth";

export function terminate(sessions: SessionStore, { id }: Actor) {
  return sessions.removeAll(id);
}
