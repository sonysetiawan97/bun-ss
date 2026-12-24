import { notFound, route, toRoutes } from "@ss/http";
import { z } from "zod";
import { greet } from "../application/greet";

const greetings = route({
  method: "GET",
  path: "/greetings",
  access: "public",
  query: z.object({ name: z.string().trim().min(1, "Name must not be empty") }),
  response: z.object({ message: z.string() }),
  handler: ({ query }) => greet(query.name),
});

/** Options for `Bun.serve`. */
export const api = { routes: toRoutes([greetings]), fetch: notFound };
