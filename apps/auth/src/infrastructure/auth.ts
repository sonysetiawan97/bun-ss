import { ForbiddenError, type Actor, type tokenVerifier } from "@ss/auth";
import {
  failure,
  HttpError,
  requestIdOf,
  unexpectedErrorOf,
  type Route,
} from "@ss/http";

export type Verify = Awaited<ReturnType<typeof tokenVerifier>>;

const actors = new WeakMap<Request, Actor>();

/** The Actor of a request whose token was accepted. A `public` route has none. */
export function getActor(request: Request): Actor | undefined {
  return actors.get(request);
}

/** The Actor, for a handler of a route that is not `public`. Throws when there is none. */
export function requireActor(request: Request): Actor {
  const actor = getActor(request);
  if (!actor)
    throw new Error(
      `${request.method} ${new URL(request.url).pathname} has no Actor`,
    );
  return actor;
}

/** Accepts the access token of a request and remembers its Actor. Gives `false` without a valid one. */
async function authenticate(request: Request, verify: Verify) {
  const token = /^Bearer (\S+)$/i.exec(
    request.headers.get("Authorization") ?? "",
  )?.[1];
  const actor = token ? await verify(token) : undefined;
  if (actor) actors.set(request, actor);
  return !!actor;
}

/** Whether the use case refused. `route` knows no Privileges, so to it that is an unexpected error. */
const isRefusal = (response: Response) =>
  unexpectedErrorOf(response) instanceof ForbiddenError;

/** Enforces the access a route states: `401` without a valid token, `403` when the use case refuses. */
export function secured(verify: Verify) {
  return (route: Route): Route => {
    if (route.access === "public") return route;
    const handle: Route["handle"] = async (request, params) => {
      const refuse = (code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) =>
        failure(new HttpError(code, message), requestIdOf(request));
      if (!(await authenticate(request, verify)))
        return refuse("UNAUTHENTICATED", "Access token is missing or invalid");
      const response = await route.handle(request, params);
      return isRefusal(response) ? refuse("FORBIDDEN", "Forbidden") : response;
    };
    return { ...route, handle };
  };
}
