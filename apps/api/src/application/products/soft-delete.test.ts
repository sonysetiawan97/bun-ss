import { ForbiddenError } from "@ss/auth";
import { afterEach, expect, setSystemTime, test } from "bun:test";
import { ProductNotFoundError, SkuTakenError } from "../../domain/product";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { list } from "./list";
import { read } from "./read";
import { softDelete } from "./soft-delete";
import { update } from "./update";

const user = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const input = { sku: "abc", name: "Kopi", price: 1000 };
const query = { filters: [], sort: [], page: 1, limit: 20 };
afterEach(() => {
  setSystemTime();
});

test("sets the deletion Audit Fields only", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, user, input);
  const later = new Date("2026-01-02T00:00:00Z");
  setSystemTime(later);
  const other = { ...user, id: crypto.randomUUID() };
  expect(await softDelete(products, other, added.id)).toEqual({
    ...added,
    deletedAt: later,
    deletedBy: other.id,
  });
});

test("a soft-deleted product is gone for List, Read, Update and Soft Delete", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, user, input);
  await softDelete(products, user, id);

  expect((await list(products, user, query)).total).toBe(0);
  for (const operation of [
    () => read(products, user, id),
    () => update(products, user, id, { name: "Teh" }),
    () => softDelete(products, user, id),
  ])
    await expect(operation()).rejects.toThrow(ProductNotFoundError);
});

test("the sku of a soft-deleted product stays taken", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, user, input);
  await softDelete(products, user, id);
  await expect(add(products, user, input)).rejects.toThrow(SkuTakenError);
});

test("refuses a Role without the Privilege", async () => {
  const guest = { ...user, role: "guest" };
  await expect(
    softDelete(inMemoryProductRepository(), guest, crypto.randomUUID()),
  ).rejects.toThrow(ForbiddenError);
});
