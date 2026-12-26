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

/** Enforces the access a route states: `401` without a valid token, `403` when the use case refuses. */
export function secured(verify: Verify) {
  return (route: Route): Route => {
    if (route.access === "public") return route;
    const handle: Route["handle"] = async (request, params) => {
      const token = /^Bearer (\S+)$/i.exec(
        request.headers.get("Authorization") ?? "",
      )?.[1];
      const actor = token ? await verify(token) : undefined;
      if (!actor)
        return failure(
          new HttpError(
            "UNAUTHENTICATED",
            "Access token is missing or invalid",
          ),
          requestIdOf(request),
        );
      actors.set(request, actor);
      const response = await route.handle(request, params);
      // `route` knows no Privileges, so to it a refusal is an unexpected error.
      if (!(unexpectedErrorOf(response) instanceof ForbiddenError))
        return response;
      return failure(
        new HttpError("FORBIDDEN", "Forbidden"),
        requestIdOf(request),
      );
    };
    return { ...route, handle };
  };
}
