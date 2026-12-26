import { toOpenApi } from "@ss/http/openapi";
import { afterAll, expect, test } from "bun:test";
import { inMemoryProductRepository } from "../application/products/in-memory-product-repository";
import { checkContract } from "./contract-check";
import { appRoutes, createApi } from "./routes";
import { signToken, verify } from "./test-token";

const routes = appRoutes(inMemoryProductRepository());
const server = Bun.serve({ port: 0, ...createApi(verify, routes) });
afterAll(() => server.stop(true));

test("unknown path returns 404", async () => {
  const res = await fetch(new URL("/unknown", server.url));
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({
    error: { code: "NOT_FOUND", message: "Not found" },
    meta: { requestId: expect.any(String) },
  });
});

interface Schema {
  type?: string;
  format?: string;
  enum?: unknown[];
  minimum?: number;
  properties?: Record<string, Schema>;
  required?: string[];
}

// The smallest value a schema accepts, so that the request reaches the use case.
function sample(schema: Schema): unknown {
  if (schema.enum) return schema.enum[0];
  if (schema.format === "uuid") return crypto.randomUUID();
  if (schema.type === "integer" || schema.type === "number")
    return Math.max(schema.minimum ?? 0, 0);
  if (schema.type === "boolean") return true;
  if (schema.type !== "object") return "a";
  return Object.fromEntries(
    (schema.required ?? []).map((key) => [
      key,
      sample(schema.properties![key]!),
    ]),
  );
}

// Read from the route definitions, so that a later route is covered too.
const guarded = routes.filter(
  ({ access }) => access !== "public" && access !== "authenticated",
);
const document = toOpenApi(guarded, { title: "test", version: "1" });

test.each(guarded.map(({ method, path }) => [method, path]))(
  "%s %s answers 403 to a Role without its Privilege",
  async (method, path) => {
    const contractPath = path.replace(/:(\w+)/g, "{$1}");
    const operation = document.paths[contractPath]![method.toLowerCase()]!;
    let url: string = path;
    const query = new URLSearchParams();
    for (const { name, in: where, required, schema } of operation.parameters) {
      const value = String(sample(schema as Schema));
      if (where === "path") url = url.replace(`:${name}`, value);
      else if (required) query.set(name, value);
    }
    const body = operation.requestBody?.content["application/json"]
      .schema as Schema;

    const res = await fetch(new URL(`${url}?${query}`, server.url), {
      method,
      headers: { Authorization: `Bearer ${await signToken("guest")}` },
      body: body && JSON.stringify(sample(body)),
    });

    expect(res.status).toBe(403);
    expect(await checkContract(res, method, contractPath)).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  },
);

test("GET /products of no records has no pages", async () => {
  const res = await fetch(new URL("/products", server.url), {
    headers: { Authorization: `Bearer ${await signToken()}` },
  });
  expect(res.status).toBe(200);
  expect(await checkContract(res, "GET", "/products")).toEqual({
    data: [],
    meta: {
      requestId: expect.any(String),
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    },
  });
});
