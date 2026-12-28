import { expect, test } from "bun:test";
import { checkProduct, InvalidProductError } from "./product";

test.each([
  [{ sku: "" }, "sku"],
  [{ sku: "a\0b" }, "sku"],
  [{ sku: "a".repeat(256) }, "sku"],
  [{ name: "" }, "name"],
  [{ name: "a\0b" }, "name"],
  [{ price: -1 }, "price"],
  [{ price: 1.5 }, "price"],
  [{ price: Number.NaN }, "price"],
])("%j is refused", (fields, field) => {
  expect(() => checkProduct(fields)).toThrow(InvalidProductError);
  expect(() => checkProduct(fields)).toThrow(field);
});

test.each([
  {},
  { sku: "a".repeat(255), name: "K", price: 0 },
  { price: Number.MAX_SAFE_INTEGER },
])("%j is accepted", (fields) => {
  expect(() => checkProduct(fields)).not.toThrow();
});
