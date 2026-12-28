import { ForbiddenError } from "@ss/auth";
import { expect, test } from "bun:test";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { list } from "./list";
import { softDelete } from "./soft-delete";

const actor = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const admin = { ...actor, role: "admin" };
const query = { filters: [], sort: [], page: 1, limit: 20 };

test("gives one page and the count of all products", async () => {
  const products = inMemoryProductRepository();
  for (const sku of ["a", "b", "c"])
    await add(products, actor, { sku, name: sku, price: 1 });
  const found = await list(products, actor, { ...query, page: 2, limit: 2 });
  expect(found.total).toBe(3);
  expect(found.products.map(({ sku }) => sku)).toEqual(["a"]);
});

test("refuses a Role without the Privilege", async () => {
  const guest = { ...actor, role: "guest" };
  await expect(list(inMemoryProductRepository(), guest, query)).rejects.toThrow(
    ForbiddenError,
  );
});

/** Two products, of which one is soft-deleted. */
async function oneDeleted() {
  const products = inMemoryProductRepository();
  const gone = await add(products, actor, { sku: "gone", name: "a", price: 1 });
  const kept = await add(products, actor, { sku: "kept", name: "b", price: 1 });
  await softDelete(products, actor, gone.id);
  return { products, gone, kept };
}

test("leaves out a soft-deleted product, also from the count", async () => {
  const { products, kept } = await oneDeleted();
  expect(await list(products, actor, query)).toEqual({
    products: [kept],
    total: 1,
  });
});

test("gives only the soft-deleted products with `deleted`", async () => {
  const { products, gone } = await oneDeleted();
  const found = await list(products, admin, { ...query, deleted: true });
  expect(found.products.map(({ id }) => id)).toEqual([gone.id]);
  expect(found.total).toBe(1);
});

test("refuses `deleted` without products:restore", async () => {
  const { products } = await oneDeleted();
  await expect(
    list(products, actor, { ...query, deleted: true }),
  ).rejects.toThrow(ForbiddenError);
});
