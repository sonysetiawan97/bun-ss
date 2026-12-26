import type { IssueToken, SessionStore } from "@ss/auth";
import { notFound, toRoutes, type Route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { version } from "../../package.json";
import type { UserRepository } from "../application/user-repository";
import { secured, type Verify } from "./auth";
import { docsRoutes } from "./docs";
import { userRoutes } from "./http/users";
import { logged, loggedRoutes } from "./logging";

/** Every route of this application. */
export function appRoutes(
  users: UserRepository,
  sessions: SessionStore,
  issue: IssueToken,
  refreshTtlSeconds?: number,
): Route[] {
  return userRoutes(users, sessions, issue, refreshTtlSeconds);
}

export const contract = toOpenApi(
  // The contract reads the definitions only, so no handler reaches these.
  appRoutes({} as UserRepository, {} as SessionStore, {} as IssueToken),
  { title: "bun-ss Auth Service API", version },
);

/** Options for `Bun.serve`. Every route in `served` gets its access enforced. */
export function createApi(verify: Verify, served: Route[]) {
  return {
    routes: loggedRoutes({
      ...toRoutes(served.map(secured(verify))),
      ...docsRoutes(contract),
    }),
    fetch: logged(notFound),
  };
}
