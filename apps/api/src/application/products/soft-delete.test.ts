import { ForbiddenError } from "@ss/auth";
import { afterAll, expect, setSystemTime, test } from "bun:test";
import {
  ProductNotDeletedError,
  ProductNotFoundError,
  SkuTakenError,
} from "../../domain/product";
import { add } from "./add";
import { hardDelete } from "./hard-delete";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { list } from "./list";
import { read } from "./read";
import { restore } from "./restore";
import { softDelete } from "./soft-delete";
import { update } from "./update";

const user = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const admin = { ...user, id: crypto.randomUUID(), role: "admin" };
const input = { sku: "abc", name: "Kopi", price: 1000 };
const query = { filters: [], sort: [], page: 1, limit: 20 };
afterAll(() => {
  setSystemTime();
});

test("a soft-deleted product is gone for List, Read, Update and Soft Delete", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, user, input);
  const later = new Date("2026-01-02T00:00:00Z");
  setSystemTime(later);

  expect(await softDelete(products, admin, added.id)).toEqual({
    ...added,
    deletedAt: later,
    deletedBy: admin.id,
  });

  expect((await list(products, user, query)).total).toBe(0);
  for (const operation of [
    () => read(products, user, added.id),
    () => update(products, user, added.id, { name: "Teh" }),
    () => softDelete(products, user, added.id),
  ])
    await expect(operation()).rejects.toThrow(ProductNotFoundError);
  await expect(add(products, user, input)).rejects.toThrow(SkuTakenError);
});

test("List of deleted products gives only those, and needs products:restore", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, user, input);
  await add(products, user, { ...input, sku: "kept" });
  await softDelete(products, user, id);
  const deleted = { ...query, deleted: true };

  const found = await list(products, admin, deleted);
  expect(found.products.map((p) => p.id)).toEqual([id]);
  expect(found.total).toBe(1);
  await expect(list(products, user, deleted)).rejects.toThrow(ForbiddenError);
});

test("Restore clears the deletion Audit Fields", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, user, input);
  await softDelete(products, user, added.id);

  expect(await restore(products, admin, added.id)).toEqual(added);
  expect(await read(products, user, added.id)).toEqual(added);
});

test("Hard Delete removes the product", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, user, input);
  await softDelete(products, user, id);

  expect(await hardDelete(products, admin, id)).toEqual({ id });
  expect(await products.read(id)).toBeUndefined();
});

test.each([restore, hardDelete])(
  "%p refuses a product that is not soft-deleted, or unknown",
  async (operation) => {
    const products = inMemoryProductRepository();
    const added = await add(products, user, input);

    await expect(operation(products, admin, added.id)).rejects.toThrow(
      ProductNotDeletedError,
    );
    await expect(
      operation(products, admin, crypto.randomUUID()),
    ).rejects.toThrow(ProductNotFoundError);
    expect(await read(products, user, added.id)).toEqual(added);
  },
);

test.each([
  [softDelete, "guest"],
  [restore, "user"],
  [hardDelete, "user"],
])("%p refuses the Role %s", async (operation, role) => {
  await expect(
    operation(
      inMemoryProductRepository(),
      { ...user, role },
      crypto.randomUUID(),
    ),
  ).rejects.toThrow(ForbiddenError);
});
