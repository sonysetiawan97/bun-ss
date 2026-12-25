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

test("a boxed BigInt is written as its digits", () => {
  const value = { id: Object(5n), list: [Object(5n)] };
  expect(logged(value).value).toEqual({ id: "5", list: ["5"] });
  expect(logged(Object(5n)).value).toBe("5");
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

const failing = {
  toJSON() {
    throw new Error("no");
  },
};

test("a failing cause is marked, the Error around it is kept", () => {
  const error = new Error("broken", { cause: failing });
  expect(logged(error).value).toMatchObject({
    message: "broken",
    stack: expect.stringContaining("broken"),
    cause: "[Unencodable]",
  });
});

test("only the failing value is replaced", () => {
  const getter = {
    get id(): number {
      throw new Error("no");
    },
    ok: 1,
  };
  const proxy = new Proxy(
    {},
    {
      ownKeys() {
        throw new Error("no");
      },
    },
  );
  const value = { list: [failing, 2], getter, proxy, other: { id: 3 } };
  expect(logged(value)).toMatchObject({
    message: "failed",
    requestId: "req-1",
    value: {
      list: ["[Unencodable]", 2],
      getter: { id: "[Unencodable]", ok: 1 },
      proxy: "[Unencodable]",
      other: { id: 3 },
    },
  });
});

test("a failing field keeps the other object fields", () => {
  const { lines, write } = collect();
  createLogger(write).info("m", { bad: failing, good: { id: 1 } });
  expect(JSON.parse(lines[0]!)).toMatchObject({
    bad: "[Unencodable]",
    good: { id: 1 },
  });
});

test("a throwing getter as a field or context field is marked", () => {
  const thrower = (key: string) =>
    Object.defineProperty({ kept: 1 }, key, {
      enumerable: true,
      get() {
        throw new Error("no");
      },
    });
  const { lines, write } = collect();
  createLogger(write, thrower("service")).info("m", thrower("id"));
  expect(JSON.parse(lines[0]!)).toMatchObject({
    message: "m",
    service: "[Unencodable]",
    id: "[Unencodable]",
    kept: 1,
  });
});

const logWithToJSON = () => {
  const { lines, write } = collect();
  const context = { toJSON: failing.toJSON, service: "api" };
  const fields = { toJSON: failing.toJSON, id: 1 };
  createLogger(write, context).info("m", fields);
  createLogger(write, context).info("m");
  createLogger(write).info("m", fields);
  return { lines, context, fields };
};

test("a field named toJSON does not take over the line", () => {
  const { lines } = logWithToJSON();
  const [both, onlyContext, onlyFields] = lines.map((line) => JSON.parse(line));
  expect(both).toMatchObject({ message: "m", service: "api", id: 1 });
  expect(onlyContext).toMatchObject({ message: "m", service: "api" });
  expect(onlyFields).toMatchObject({ message: "m", id: 1 });
  for (const line of [both, onlyContext, onlyFields])
    expect(line).not.toHaveProperty("toJSON");
});

test("logging leaves the context and fields unchanged", () => {
  const { context, fields } = logWithToJSON();
  expect(context).toEqual({ toJSON: failing.toJSON, service: "api" });
  expect(fields).toEqual({ toJSON: failing.toJSON, id: 1 });
});

test("values that JSON already handles are written the same way", () => {
  const value = {
    at: new Date("2026-12-24T10:00:00.000Z"),
    boxed: [new Number(1), new String("a"), new Boolean(false)],
    gaps: [undefined, () => 1],
    skipped: undefined,
  };
  expect(logged(value).value).toEqual({
    at: "2026-12-24T10:00:00.000Z",
    boxed: [1, "a", false],
    gaps: [null, null],
  });
});

test("a field too deep to write is marked, the line keeps the rest", () => {
  let deep: unknown = 1;
  for (let depth = 0; depth < 100_000; depth++) deep = [deep];
  const { lines, write } = collect();
  createLogger(write).info("m", {
    deep,
    'say "hi"': { id: 1 },
    skipped: undefined,
  });
  expect(JSON.parse(lines[0]!)).toEqual({
    time: expect.any(String),
    level: "info",
    message: "m",
    deep: "[Unencodable]",
    'say "hi"': { id: 1 },
  });
}, 10_000);
