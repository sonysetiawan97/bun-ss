import { notFound, requestError, route, toRoutes, type Route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { z } from "zod";
import { version } from "../../package.json";
import { greet } from "../application/greet";
import { EmptyNameError } from "../domain/greeting";
import { secured, type Verify } from "./auth";
import { docsRoutes } from "./docs";
import { logged, loggedRoutes } from "./logging";

const greetings = route({
  method: "GET",
  path: "/greetings",
  access: "public",
  query: z.object({ name: z.string() }),
  response: z.object({ message: z.string() }),
  handler: ({ query }) => {
    try {
      return greet(query.name);
    } catch (error) {
      if (!(error instanceof EmptyNameError)) throw error;
      throw requestError("query", [{ field: "name", message: error.message }]);
    }
  },
});

const routes = [greetings];

export const contract = toOpenApi(routes, { title: "bun-ss API", version });

/** Options for `Bun.serve`. Every route in `served` gets its access enforced. */
export function createApi(verify: Verify, served: Route[] = routes) {
  return {
    routes: loggedRoutes({
      ...toRoutes(served.map(secured(verify))),
      ...docsRoutes(contract),
    }),
    fetch: logged(notFound),
  };
}
