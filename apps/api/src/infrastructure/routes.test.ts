import { afterAll, expect, test } from "bun:test";
import { checkContract } from "./contract-check";
import { createApi } from "./routes";
import { verify } from "./test-token";

const server = Bun.serve({ port: 0, ...createApi(verify) });
afterAll(() => server.stop(true));

const meta = { requestId: expect.any(String) };

test("GET /greetings returns the greeting", async () => {
  const res = await fetch(
    new URL("/greetings?name=Ada%20Lovelace", server.url),
  );
  expect(res.status).toBe(200);
  expect(await checkContract(res, "GET", "/greetings")).toEqual({
    data: { message: "Hello, Ada Lovelace!" },
    meta,
  });
});

test.each([
  ["/greetings", expect.any(String)],
  ["/greetings?name=Ada&name=Bob", expect.any(String)],
  ["/greetings?name=%20", "Name must not be empty"],
])("GET %s rejects the name", async (path, message) => {
  const res = await fetch(new URL(path, server.url));
  expect(res.status).toBe(400);
  expect(await checkContract(res, "GET", "/greetings")).toEqual({
    error: {
      code: "INVALID_QUERY",
      message: "Query is invalid",
      details: [{ field: "name", message }],
    },
    meta,
  });
});

test("unknown path returns 404", async () => {
  const res = await fetch(new URL("/unknown", server.url));
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({
    error: { code: "NOT_FOUND", message: "Not found" },
    meta,
  });
});
