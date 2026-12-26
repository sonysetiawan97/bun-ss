import { requestIdOf, unexpectedErrorOf } from "@ss/http";
import { createLogger } from "@ss/logger";
import { fileDestination } from "@ss/logger/file";
import { resolve } from "node:path";
import { getActor } from "./auth";

const appDir = resolve(import.meta.dir, "../..");

const log = createLogger((line) => {
  console.log(line);
  fileDestination(resolve(appDir, process.env.LOG_DIR || "logs"))(line);
});

type Handler = (request: Request) => Response | Promise<Response>;

function levelOf(status: number) {
  if (status >= 500) return "error";
  return status >= 400 ? "warn" : "info";
}

/** Writes one line for each request: answered by the handler, or failed. */
export function logged(handler: Handler) {
  return async (request: Request) => {
    const start = performance.now();
    const requestId = requestIdOf(request);
    const write = (status: number, error: unknown) =>
      log[levelOf(status)]("request", {
        requestId,
        method: request.method,
        // Never the query string: it may carry secrets.
        path: new URL(request.url).pathname,
        status,
        durationMs: Math.round(performance.now() - start),
        actorId: getActor(request)?.id ?? null,
        error,
      });
    let response: Response;
    try {
      response = await handler(request);
    } catch (error) {
      // 500 is what `Bun.serve` answers for a thrown error.
      write(500, error);
      throw error;
    }
    write(response.status, unexpectedErrorOf(response));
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
