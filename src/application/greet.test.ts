import { expect, test } from "bun:test";
import { greet } from "./greet";

test("sends the greeting to the output", () => {
  const shown: string[] = [];
  greet(" World ", { show: (message) => shown.push(message) });
  expect(shown).toEqual(["Hello, World!"]);
});

test("rejects an empty name without output", () => {
  const shown: string[] = [];
  expect(() => greet("  ", { show: (message) => shown.push(message) })).toThrow(
    "Name must not be empty",
  );
  expect(shown).toEqual([]);
});
