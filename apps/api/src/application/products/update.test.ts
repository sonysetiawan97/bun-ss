import { ForbiddenError } from "@ss/auth";
import { afterAll, expect, setSystemTime, test } from "bun:test";
import {
  InvalidProductError,
  ProductNotFoundError,
  SkuTakenError,
} from "../../domain/product";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { read } from "./read";
import { update } from "./update";

const actor = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const other = { ...actor, id: crypto.randomUUID() };
const input = { sku: "abc", name: "Kopi", price: 1000 };
afterAll(() => {
  setSystemTime();
});

test("changes the sent fields and the update Audit Fields only", async () => {
  const products = inMemoryProductRepository();
  setSystemTime(new Date("2026-01-01T00:00:00Z"));
  const added = await add(products, actor, input);
  const later = new Date("2026-01-02T00:00:00Z");
  setSystemTime(later);

  const updated = await update(products, other, added.id, { price: 2000 });

  expect(updated).toEqual({
    ...added,
    price: 2000,
    updatedAt: later,
    updatedBy: other.id,
  });
  expect(await read(products, actor, added.id)).toEqual(updated);
});

test("takes the product's own sku", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, actor, input);
  expect(await update(products, actor, id, { sku: "abc" })).toMatchObject({
    sku: "abc",
  });
});

test("refuses the sku of another product, and changes nothing", async () => {
  const products = inMemoryProductRepository();
  const { id } = await add(products, actor, input);
  await add(products, actor, { ...input, sku: "taken" });
  await expect(
    update(products, actor, id, { sku: "taken", name: "Teh" }),
  ).rejects.toThrow(SkuTakenError);
  expect(await read(products, actor, id)).toMatchObject(input);
});

test("does not find an unknown or a soft-deleted product", async () => {
  const products = inMemoryProductRepository();
  const product = await add(products, actor, input);
  const deleted = { ...product, id: Bun.randomUUIDv7(), sku: "x" };
  await products.add({ ...deleted, deletedAt: new Date() });

  for (const id of [crypto.randomUUID(), deleted.id])
    await expect(update(products, actor, id, { name: "Teh" })).rejects.toThrow(
      ProductNotFoundError,
    );
  expect((await products.read(deleted.id))!.name).toBe("Kopi");
});

test("refuses a change that breaks a rule, and changes nothing", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, actor, input);
  await expect(
    update(products, actor, added.id, { name: "Teh", sku: "" }),
  ).rejects.toThrow(InvalidProductError);
  expect(await read(products, actor, added.id)).toEqual(added);
});

test("refuses a Role without the Privilege", async () => {
  const guest = { ...actor, role: "guest" };
  const products = inMemoryProductRepository();
  await expect(
    update(products, guest, crypto.randomUUID(), {}),
  ).rejects.toThrow(ForbiddenError);
});
