import { expect, test } from "bun:test";
import { EmptyNameError } from "../domain/greeting";
import { greet } from "./greet";

test("returns the greeting", () => {
  expect(greet(" World ")).toEqual({ message: "Hello, World!" });
});

test("rejects an empty name", () => {
  expect(() => greet("  ")).toThrow(EmptyNameError);
});
