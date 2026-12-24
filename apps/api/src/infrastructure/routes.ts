import { notFound, route, toRoutes } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { z } from "zod";
import { version } from "../../package.json";
import { greet } from "../application/greet";
import { docsRoutes } from "./docs";
import { logged, loggedRoutes } from "./logging";

const greetings = route({
  method: "GET",
  path: "/greetings",
  access: "public",
  query: z.object({ name: z.string().trim().min(1, "Name must not be empty") }),
  response: z.object({ message: z.string() }),
  handler: ({ query }) => greet(query.name),
});

const routes = [greetings];

export const contract = toOpenApi(routes, { title: "bun-ss API", version });

/** Options for `Bun.serve`. */
export const api = {
  routes: loggedRoutes({ ...toRoutes(routes), ...docsRoutes(contract) }),
  fetch: logged(notFound),
};
