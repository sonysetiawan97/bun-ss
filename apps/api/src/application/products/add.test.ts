import { ForbiddenError } from "@ss/auth";
import { expect, test } from "bun:test";
import { InvalidProductError, SkuTakenError } from "../../domain/product";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";

const actor = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const input = { sku: "abc", name: "Kopi", price: 1000 };

test("stores a draft with a UUIDv7 and the add and update Audit Fields", async () => {
  const products = inMemoryProductRepository();
  const before = Date.now();
  const product = await add(products, actor, input);

  expect(product).toMatchObject({
    ...input,
    status: "draft",
    createdBy: actor.id,
    updatedBy: actor.id,
    deletedAt: null,
    deletedBy: null,
  });
  expect(product.id[14]).toBe("7");
  expect(product.createdAt.getTime()).toBeGreaterThanOrEqual(before);
  expect(product.updatedAt).toEqual(product.createdAt);
  expect(await products.read(product.id)).toEqual(product);
});

test("keeps the given status", async () => {
  const products = inMemoryProductRepository();
  const product = await add(products, actor, { ...input, status: "sold" });
  expect(product.status).toBe("sold");
});

test("refuses a taken sku, and respects letter case", async () => {
  const products = inMemoryProductRepository();
  await add(products, actor, input);
  await add(products, actor, { ...input, sku: "ABC" });
  await expect(add(products, actor, input)).rejects.toThrow(SkuTakenError);
});

test("refuses a product that breaks a rule, and stores nothing", async () => {
  const products = inMemoryProductRepository();
  await expect(add(products, actor, { ...input, price: -1 })).rejects.toThrow(
    InvalidProductError,
  );
  // The sku is still free.
  await add(products, actor, input);
});

test("refuses a Role without the Privilege", async () => {
  const products = inMemoryProductRepository();
  const guest = { ...actor, role: "guest" };
  await expect(add(products, guest, input)).rejects.toThrow(ForbiddenError);
});
