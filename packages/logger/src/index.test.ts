import { afterEach, expect, setSystemTime, test } from "bun:test";
import { createLogger } from "@ss/logger";

afterEach(() => {
  setSystemTime();
});

const collect = () => {
  const lines: string[] = [];
  return { lines, write: (line: string) => void lines.push(line) };
};

test.each(["debug", "info", "warn", "error"] as const)(
  "%s writes one JSON line with its level and the context fields",
  (level) => {
    setSystemTime(new Date("2026-12-24T10:00:00.000Z"));
    const { lines, write } = collect();
    createLogger(write, { service: "api" })[level]("two\nlines", { id: 1 });
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("\n");
    expect(JSON.parse(lines[0]!)).toEqual({
      time: "2026-12-24T10:00:00.000Z",
      level,
      message: "two\nlines",
      service: "api",
      id: 1,
    });
  },
);

test("fields cannot replace time, level or message", () => {
  const { lines, write } = collect();
  createLogger(write).info("real", { level: "error", message: "fake" });
  expect(JSON.parse(lines[0]!)).toMatchObject({
    level: "info",
    message: "real",
  });
});

test("an Error keeps its name, message, stack and cause", () => {
  const { lines, write } = collect();
  const error = new TypeError("broken", { cause: new Error("why") });
  createLogger(write).error("failed", { error });
  expect(JSON.parse(lines[0]!).error).toMatchObject({
    name: "TypeError",
    message: "broken",
    stack: expect.stringContaining("broken"),
    cause: { message: "why" },
  });
});

const logged = (value: unknown) => {
  const { lines, write } = collect();
  createLogger(write).error("failed", { requestId: "req-1", value });
  expect(lines).toHaveLength(1);
  return JSON.parse(lines[0]!);
};

test("a BigInt is written as its digits", () => {
  expect(logged({ id: 12345678901234567890n }).value).toEqual({
    id: "12345678901234567890",
  });
});

test("a cycle is marked, a value used twice is not", () => {
  const node: Record<string, unknown> = { name: "a" };
  node.self = node;
  const shared = { id: 1 };
  expect(logged({ node, list: [shared, shared] }).value).toEqual({
    node: { name: "a", self: "[Circular]" },
    list: [{ id: 1 }, { id: 1 }],
  });
});

test("an Error that is its own cause is marked", () => {
  const error = new Error("loop");
  error.cause = error;
  expect(logged(error).value).toMatchObject({
    message: "loop",
    cause: "[Circular]",
  });
});

test("a field that cannot be encoded still gives a line", () => {
  const value = {
    toJSON() {
      throw new Error("no");
    },
  };
  expect(logged(value)).toMatchObject({
    level: "error",
    message: "failed",
    requestId: "req-1",
    encodingError: "Error: no",
  });
});
