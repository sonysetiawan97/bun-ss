import type { Actor } from "@ss/auth";
import type { SessionRepository } from "./session-repository";

export function terminate(sessions: SessionRepository, { id }: Actor) {
  return sessions.removeAll(id);
}
