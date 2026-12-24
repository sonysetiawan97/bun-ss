import { requestIdOf, unexpectedErrorOf } from "@ss/http";
import { createLogger } from "@ss/logger";
import { fileDestination } from "@ss/logger/file";
import { resolve } from "node:path";

const appDir = resolve(import.meta.dir, "../..");

const log = createLogger((line) => {
  console.log(line);
  fileDestination(resolve(appDir, process.env.LOG_DIR || "logs"))(line);
});

type Handler = (request: Request) => Response | Promise<Response>;

/** Writes one line for each request the handler answers. */
export function logged(handler: Handler) {
  return async (request: Request) => {
    const start = performance.now();
    const requestId = requestIdOf(request);
    const response = await handler(request);
    const { status } = response;
    log[status >= 500 ? "error" : status >= 400 ? "warn" : "info"]("request", {
      requestId,
      method: request.method,
      // Never the query string: it may carry secrets.
      path: new URL(request.url).pathname,
      status,
      durationMs: Math.round(performance.now() - start),
      actorId: null,
      error: unexpectedErrorOf(response),
    });
    return response;
  };
}

/** `logged` for every handler of a `Bun.serve` `routes` object. */
export function loggedRoutes(
  routes: Record<string, Partial<Record<string, Handler>>>,
) {
  return Object.fromEntries(
    Object.entries(routes).map(([path, methods]) => [
      path,
      Object.fromEntries(
        Object.entries(methods).map(([method, handler]) => [
          method,
          logged(handler!),
        ]),
      ),
    ]),
  );
}
