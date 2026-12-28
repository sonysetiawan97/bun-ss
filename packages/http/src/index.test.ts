import { afterAll, expect, spyOn, test } from "bun:test";
import {
  HttpError,
  notFound,
  requestError,
  route,
  toRoutes,
  unexpectedErrorOf,
  type ErrorCode,
} from "@ss/http";
import { z } from "zod";

const response = z.object({ ok: z.boolean() });
const codes: ErrorCode[] = [
  "VALIDATION_ERROR",
  "INVALID_QUERY",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "INTERNAL_ERROR",
];

const crash = route({
  method: "GET",
  path: "/crash",
  access: "authenticated",
  response,
  handler: () => {
    throw new Error("secret detail");
  },
});

const server = Bun.serve({
  port: 0,
  fetch: notFound,
  routes: toRoutes([
    route({
      method: "POST",
      path: "/items/:id",
      access: "items:add",
      params: z.object({ id: z.uuid() }),
      query: z.object({ dry: z.enum(["true", "false"]).optional() }),
      body: z.object({ name: z.string(), tags: z.array(z.string()) }),
      response: z.object({
        id: z.string(),
        name: z.string(),
        dry: z.boolean(),
      }),
      status: 201,
      handler: ({ params, query, body }) => ({
        id: params.id,
        name: body.name,
        dry: query.dry === "true",
      }),
    }),
    route({
      method: "GET",
      path: "/items/:id",
      access: "public",
      response: z.null(),
      handler: () => null,
    }),
    route({
      method: "GET",
      path: "/fail/:code",
      access: "public",
      params: z.object({ code: z.string() }),
      response,
      handler: ({ params }) => {
        throw new HttpError(params.code as ErrorCode, "Nope");
      },
    }),
    crash,
  ]),
});
afterAll(() => server.stop(true));

const id = "0190f0a0-0000-7000-8000-000000000000";
const call = (path: string, init?: RequestInit) =>
  fetch(new URL(path, server.url), init);
const post = (path: string, body: string) =>
  call(path, { method: "POST", body });
const meta = { requestId: expect.any(String) };

test("a valid request reaches the handler as typed data", async () => {
  const res = await post(
    `/items/${id}?dry=true`,
    JSON.stringify({ name: "Kopi", tags: [] }),
  );
  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({
    data: { id, name: "Kopi", dry: true },
    meta,
  });
});

test("routes sharing a path answer by method", async () => {
  const res = await call(`/items/${id}`);
  expect(res.status).toBe(200);
});

test("a null result stays in data", async () => {
  const res = await call(`/items/${id}`);
  expect(await res.json()).toEqual({ data: null, meta });
});

test("a wrong body or path parameter answers 400 VALIDATION_ERROR naming each field", async () => {
  const res = await post("/items/1?dry=maybe", JSON.stringify({ tags: [1] }));
  expect(res.status).toBe(400);
  const { error } = (await res.json()) as {
    error: { code: string; details: { field: string }[] };
  };
  expect(error.code).toBe("VALIDATION_ERROR");
  expect(error.details.map((d) => d.field).sort()).toEqual([
    "dry",
    "id",
    "name",
    "tags.0",
  ]);
});

test("a body that is not JSON answers 400 VALIDATION_ERROR", async () => {
  const res = await post(`/items/${id}`, "{");
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({
    error: {
      code: "VALIDATION_ERROR",
      message: "Request is invalid",
      details: [{ field: "body", message: "Must be valid JSON" }],
    },
    meta,
  });
});

test("invalid JSON is reported with the wrong path parameter and query", async () => {
  const res = await post("/items/1?dry=maybe", "{");
  expect(res.status).toBe(400);
  const { error } = (await res.json()) as {
    error: { code: string; details: { field: string }[] };
  };
  expect(error.code).toBe("VALIDATION_ERROR");
  expect(error.details.map((d) => d.field).sort()).toEqual([
    "body",
    "dry",
    "id",
  ]);
});

test.each(["?dry=maybe", "?dry=true&dry=true"])(
  "a wrong query string %s answers 400 INVALID_QUERY",
  async (query) => {
    const res = await post(
      `/items/${id}${query}`,
      JSON.stringify({ name: "Kopi", tags: [] }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "INVALID_QUERY",
        message: "Query is invalid",
        details: [{ field: "dry", message: expect.any(String) }],
      },
      meta,
    });
  },
);

test("an application builds the error of a wrong query from its fields", () => {
  const details = [{ field: "name", message: "Nope" }];
  const error = requestError("query", details);
  expect(error).toBeInstanceOf(HttpError);
  expect(error).toMatchObject({
    code: "INVALID_QUERY",
    message: "Query is invalid",
    details,
  });
});

test.each(
  codes.map(
    (code, i) => [code, [400, 400, 401, 403, 404, 409, 500][i]!] as const,
  ),
)("%s answers %d", async (code, status) => {
  const res = await call(`/fail/${code}`);
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ error: { code, message: "Nope" }, meta });
});

test("an unexpected error answers 500 without detail", async () => {
  const res = await call("/crash", { headers: { "X-Request-Id": "abc" } });
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({
    error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    meta: { requestId: "abc" },
  });
});

test("the Library prints nothing for an unexpected error", async () => {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map(
    (method) => spyOn(console, method).mockImplementation(() => {}),
  );
  try {
    await call("/crash");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
});

test("the application reads the error of an unexpected failure", async () => {
  const res = await crash.handle(new Request(`${server.url}crash`));
  expect(unexpectedErrorOf(res)).toEqual(new Error("secret detail"));
});

test("an unknown path or method answers 404 NOT_FOUND", async () => {
  for (const res of [
    await call("/unknown"),
    await call(`/items/${id}`, { method: "DELETE" }),
  ]) {
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Not found" },
      meta,
    });
  }
});

const requestId = async (header?: string) => {
  const res = await call("/unknown", {
    headers: header === undefined ? {} : { "X-Request-Id": header },
  });
  return ((await res.json()) as { meta: { requestId: string } }).meta.requestId;
};

test.each(["a", "Ab9-_.", "x".repeat(128)])(
  "a valid X-Request-Id %s comes back",
  async (header) => {
    expect(await requestId(header)).toBe(header);
  },
);

test.each([undefined, "has space", "a/b", "x".repeat(129)])(
  "X-Request-Id %s is replaced by a new ID",
  async (header) => {
    const first = await requestId(header);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(await requestId(header)).not.toBe(first);
  },
);

// Checked by `bun run typecheck`, not at run time. Each directive sits on the line above the one that must fail.
void (() => {
  const ok = () => ({ ok: true });
  // @ts-expect-error a route must state its access
  route({ method: "GET", path: "/", response, handler: ok });
  // @ts-expect-error access is `public`, `authenticated` or a Privilege
  route({ method: "GET", path: "/", access: "pubic", response, handler: ok });
  route({
    method: "GET",
    path: "/",
    access: "public",
    response,
    // @ts-expect-error the handler returns what the response schema describes
    handler: () => ({ ok: 1 }),
  });
  route({
    method: "GET",
    path: "/",
    access: "public",
    response,
    // @ts-expect-error there is no body without a body schema
    handler: ({ body }) => ({ ok: body.ok }),
  });
});

test("a paginated route puts the pagination and its total pages in meta", async () => {
  const listing = route({
    method: "GET",
    path: "/items",
    access: "public",
    response: z.array(z.string()),
    paginated: true,
    handler: () => ({
      data: ["a"],
      pagination: { page: 2, limit: 2, total: 3 },
    }),
  });
  const res = await listing.handle(new Request("http://localhost/items"));
  expect(await res.json()).toMatchObject({
    data: ["a"],
    meta: { pagination: { page: 2, limit: 2, total: 3, totalPages: 2 } },
  });
});
