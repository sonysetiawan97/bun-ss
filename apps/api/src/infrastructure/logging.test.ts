import { route, toRoutes } from "@ss/http";
import {
  afterAll,
  beforeEach,
  expect,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { z } from "zod";
import { logged, loggedRoutes } from "./logging";
import { createApi } from "./routes";
import { verify } from "./test-token";

const dir = mkdtempSync(`${tmpdir()}/api-logs-`);
const before = process.env.LOG_DIR;
const boom = route({
  method: "POST",
  path: "/boom",
  access: "public",
  body: z.object({ password: z.string() }),
  response: z.null(),
  handler: () => {
    throw new Error("database is on fire");
  },
});
const cyclic: Record<string, unknown> = {};
cyclic.self = cyclic;
const causes: Record<string, unknown> = { cyclic, bigint: { id: 1n } };
const caused = Object.entries(causes).map(([name, cause]) =>
  route({
    method: "GET",
    path: `/${name}`,
    access: "public",
    response: z.null(),
    handler: () => {
      throw new Error("wrapped", { cause });
    },
  }),
);
const hello = route({
  method: "GET",
  path: "/hello",
  access: "public",
  query: z.object({ name: z.string() }),
  response: z.null(),
  handler: () => null,
});
const server = Bun.serve({ port: 0, ...createApi(verify, [hello]) });
const broken = Bun.serve({
  port: 0,
  routes: loggedRoutes(toRoutes([boom, ...caused])),
  fetch: logged(() => new Response(null, { status: 404 })),
});
const stdout = spyOn(console, "log");
const stderr = spyOn(console, "error");

beforeEach(() => {
  process.env.LOG_DIR = dir;
  stdout.mockReset().mockImplementation(() => {});
  stderr.mockReset().mockImplementation(() => {});
});
afterAll(() => {
  if (before === undefined) delete process.env.LOG_DIR;
  else process.env.LOG_DIR = before;
  stdout.mockRestore();
  stderr.mockRestore();
  setSystemTime();
  server.stop(true);
  broken.stop(true);
  rmSync(dir, { recursive: true, force: true });
});

const lines = () => stdout.mock.calls.map(([line]) => JSON.parse(line));

test.each([
  ["/hello?name=Secretname", 200, "info"],
  ["/hello", 400, "warn"],
  ["/unknown?token=Secretname", 404, "warn"],
  ["/openapi.json", 200, "info"],
  ["/docs", 200, "info"],
])("GET %s gives one %d line at level %s", async (path, status, level) => {
  const res = await fetch(new URL(path, server.url), {
    headers: { "X-Request-Id": "req-1", Authorization: "Bearer Secretheader" },
  });
  expect(res.status).toBe(status);
  await res.text();
  expect(lines()).toEqual([
    {
      time: expect.any(String),
      level,
      message: "request",
      requestId: "req-1",
      method: "GET",
      path: path.split("?")[0],
      status,
      durationMs: expect.any(Number),
      actorId: null,
    },
  ]);
  expect(stdout.mock.calls[0]![0]).not.toContain("Secret");
});

test("a new request ID is the same in the response and in the line", async () => {
  const res = await fetch(new URL("/hello?name=Ada", server.url));
  const { meta } = (await res.json()) as { meta: { requestId: string } };
  expect(lines()[0].requestId).toBe(meta.requestId);
});

test("status 500 logs as error with its detail, without the body", async () => {
  const res = await fetch(new URL("/boom", broken.url), {
    method: "POST",
    body: JSON.stringify({ password: "Secretpassword" }),
  });
  expect(res.status).toBe(500);
  expect(await res.text()).not.toContain("fire");
  expect(lines()).toMatchObject([
    { level: "error", status: 500, error: { message: "database is on fire" } },
  ]);
  expect(stdout.mock.calls[0]![0]).not.toContain("Secret");
  expect(stderr).not.toHaveBeenCalled();
});

test.each(["cyclic", "bigint"])(
  "an error with a %s cause keeps the Standard Response and its line",
  async (name) => {
    const res = await fetch(new URL(`/${name}`, broken.url));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({
      error: { code: "INTERNAL_ERROR" },
      meta: { requestId: expect.any(String) },
    });
    expect(lines()).toMatchObject([
      { level: "error", status: 500, error: { message: "wrapped" } },
    ]);
  },
);

const failures: [string, (error: Error) => Promise<Response>][] = [
  [
    "throws",
    (error) => {
      throw error;
    },
  ],
  ["rejects", (error) => Promise.reject(error)],
];

test.each(failures)(
  "a handler that %s gives one error line",
  async (_, fail) => {
    const error = new Error("handler is on fire");
    const request = new Request("http://localhost/fire?token=Secretname", {
      headers: { "X-Request-Id": "req-2" },
    });
    await logged(() => fail(error))(request).catch(() => {});
    expect(lines()).toEqual([
      {
        time: expect.any(String),
        level: "error",
        message: "request",
        requestId: "req-2",
        method: "GET",
        path: "/fire",
        status: 500,
        durationMs: expect.any(Number),
        actorId: null,
        error: expect.objectContaining({ message: "handler is on fire" }),
      },
    ]);
  },
);

test.each(failures)(
  "the caller of a handler that %s receives the same error",
  async (_, fail) => {
    const error = new Error("handler is on fire");
    const request = new Request("http://localhost/fire");
    await expect(logged(() => fail(error))(request)).rejects.toBe(error);
  },
);

test("LOG_DIR holds the same lines, by UTC date", async () => {
  setSystemTime(new Date("2027-03-04T00:00:01Z"));
  await fetch(new URL("/hello?name=Ada", server.url));
  setSystemTime();
  expect(await Bun.file(`${dir}/27/03/04/log`).text()).toBe(
    `${stdout.mock.calls[0]![0]}\n`,
  );
});

test("an unwritable LOG_DIR does not fail requests", async () => {
  await Bun.write(`${dir}/taken`, "");
  process.env.LOG_DIR = `${dir}/taken`;
  const res = await fetch(new URL("/hello?name=Ada", server.url));
  expect(res.status).toBe(200);
  expect(lines()).toHaveLength(1);
  expect(stderr).toHaveBeenCalledWith(
    "Cannot write the log file:",
    expect.any(Error),
  );
});
