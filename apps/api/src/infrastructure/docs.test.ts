import { notFound } from "@ss/http";
import { afterAll, expect, test } from "bun:test";
import { checkContract } from "./contract-check";
import { docsRoutes } from "./docs";
import { contract, createApi } from "./routes";
import { verify } from "./test-token";

const server = Bun.serve({ port: 0, ...createApi(verify, []) });
afterAll(() => server.stop(true));

const get = (path: string) => fetch(new URL(path, server.url));

test("openapi.json matches the route definitions", async () => {
  // Run `bun run openapi` after changing a route.
  const committed = await Bun.file(
    new URL("../../openapi.json", import.meta.url),
  ).json();
  expect(committed).toEqual(contract);
});

test("GET /openapi.json serves the API Contract", async () => {
  const res = await get("/openapi.json");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual(contract);
});

test("GET /docs shows the API Contract in a pinned Swagger UI", async () => {
  const res = await get("/docs");
  expect(res.status).toBe(200);
  expect(res.headers.get("Content-Type")).toStartWith("text/html");
  const html = await res.text();
  expect(html).toContain("swagger-ui-dist@5.36.0/swagger-ui-bundle.js");
  expect(html).toContain("swagger-ui-dist@5.36.0/swagger-ui.css");
  expect(html).toContain('url: "/openapi.json"');
});

test.each(["/openapi.json", "/docs"])(
  "GET %s answers 404 in production",
  async (path) => {
    const before = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    let production;
    try {
      production = Bun.serve({
        port: 0,
        routes: docsRoutes(contract),
        fetch: notFound,
      });
    } finally {
      process.env.NODE_ENV = before;
    }
    try {
      const res = await fetch(new URL(path, production.url));
      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
    } finally {
      production.stop(true);
    }
  },
);

test("the contract check fails on a body that differs from its schema", async () => {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const product = {
    id,
    sku: "abc",
    name: "Kopi",
    price: 1,
    status: "draft",
    createdAt: now,
    createdBy: id,
    updatedAt: now,
    updatedBy: id,
    deletedAt: null,
    deletedBy: null,
  };
  const check = (data: object) =>
    checkContract(
      Response.json({ data, meta: { requestId: "a" } }),
      "GET",
      "/products/{id}",
    );
  await check(product);
  for (const data of [
    { ...product, price: "1" },
    { ...product, extra: true },
    {},
  ]) {
    await expect(check(data)).rejects.toThrow();
  }
});

test("the contract check fails on a status that is not declared", async () => {
  await expect(
    checkContract(new Response("{}", { status: 418 }), "GET", "/products/{id}"),
  ).rejects.toThrow("does not declare 418");
});
