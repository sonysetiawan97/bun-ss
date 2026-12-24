import { HttpError, notFound, route, toRoutes } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { z } from "zod";
import { version } from "../../package.json";
import { greet } from "../application/greet";
import { EmptyNameError } from "../domain/greeting";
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
      throw new HttpError("INVALID_QUERY", "Query is invalid", [
        { field: "name", message: error.message },
      ]);
    }
  },
});

const routes = [greetings];

export const contract = toOpenApi(routes, { title: "bun-ss API", version });

/** Options for `Bun.serve`. */
export const api = {
  routes: loggedRoutes({ ...toRoutes(routes), ...docsRoutes(contract) }),
  fetch: logged(notFound),
};
