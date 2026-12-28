import type { SessionStore } from "@ss/auth";

/** What the Auth Service needs besides the storage of `@ss/auth`. */
export interface SessionRepository extends SessionStore {
  removeAll(userId: string): Promise<void>;
}
