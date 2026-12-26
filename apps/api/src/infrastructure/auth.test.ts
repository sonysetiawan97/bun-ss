import { checkPrivilege, type Actor } from "@ss/auth";
import { route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { afterAll, beforeEach, expect, spyOn, test } from "bun:test";
import { z } from "zod";
import { getActor } from "./auth";
import { checkContract } from "./contract-check";
import { createApi } from "./routes";
import { signToken, verify } from "./test-token";

// A use case made for these tests, until `products` exists.
function removeThing(actor: Actor) {
  checkPrivilege({ admin: ["things:remove"] }, actor.role, "things:remove");
  return actor;
}

const actor = z.object({ id: z.string(), role: z.string() });
const routes = [
  route({
    method: "DELETE",
    path: "/things",
    access: "things:remove",
    response: actor,
    handler: ({ request }) => removeThing(getActor(request)!),
  }),
  route({
    method: "GET",
    path: "/me",
    access: "authenticated",
    query: z.object({ n: z.literal("1").optional() }),
    response: actor,
    handler: ({ request }) => getActor(request)!,
  }),
  route({
    method: "GET",
    path: "/open",
    access: "public",
    response: z.boolean(),
    handler: ({ request }) => getActor(request) !== undefined,
  }),
];
const document = toOpenApi(routes, { title: "test", version: "1" });
const server = Bun.serve({ port: 0, ...createApi(verify, routes) });
const stdout = spyOn(console, "log");
beforeEach(() => void stdout.mockReset().mockImplementation(() => {}));
afterAll(() => {
  stdout.mockRestore();
  server.stop(true);
});

const call = (method: string, path: string, authorization?: string) =>
  fetch(new URL(path, server.url), {
    method,
    headers:
      authorization === undefined ? {} : { Authorization: authorization },
  });
const lines = () => stdout.mock.calls.map(([line]) => JSON.parse(line));

test.each([
  ["no token", undefined],
  ["no scheme", await signToken()],
  ["another scheme", `Basic ${await signToken()}`],
  ["a malformed token", "Bearer nonsense"],
  ["an expired token", `Bearer ${await signToken("user", "-1s")}`],
])("a route that is not public answers 401 to %s", async (_, header) => {
  // The wrong query shows that the token is checked before the request.
  const res = await call("GET", "/me?n=2", header);
  expect(res.status).toBe(401);
  expect(await checkContract(res, "GET", "/me", document)).toMatchObject({
    error: { code: "UNAUTHENTICATED" },
  });
  expect(lines()).toMatchObject([{ status: 401, actorId: null }]);
});

test("the use case receives the Actor, and the log line holds its ID", async () => {
  const res = await call("GET", "/me", `Bearer ${await signToken()}`);
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({
    data: { id: "user-1", role: "user" },
  });
  expect(lines()).toMatchObject([{ actorId: "user-1" }]);
});

test("a use case called without the Privilege answers 403", async () => {
  const res = await call("DELETE", "/things", `Bearer ${await signToken()}`);
  expect(res.status).toBe(403);
  expect(await checkContract(res, "DELETE", "/things", document)).toEqual({
    error: { code: "FORBIDDEN", message: "Forbidden" },
    meta: { requestId: expect.any(String) },
  });
  expect(lines()).toMatchObject([
    { level: "warn", status: 403, actorId: "user-1" },
  ]);
  expect(lines()[0]).not.toHaveProperty("error");
});

test("a use case called with the Privilege answers", async () => {
  const token = await signToken("admin");
  const res = await call("DELETE", "/things", `Bearer ${token}`);
  expect(res.status).toBe(200);
});

test.each([
  ["no token", undefined],
  ["an invalid token", "Bearer nonsense"],
  ["a valid token", `Bearer ${await signToken()}`],
])("a public route does not read %s", async (_, header) => {
  const res = await call("GET", "/open", header);
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ data: false });
});
