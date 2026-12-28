import type { IssueToken } from "@ss/auth";
import type { SessionRepository } from "./session-repository";
import type { UserRepository } from "./user-repository";

/** What the use cases of the Auth Service work with. */
export interface Dependencies {
  users: UserRepository;
  sessions: SessionRepository;
  issue: IssueToken;
  /** How long a Session lasts without a refresh. The default is that of `@ss/auth`. */
  refreshTtlSeconds?: number;
}
