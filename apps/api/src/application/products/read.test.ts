import { ForbiddenError } from "@ss/auth";
import { expect, test } from "bun:test";
import { ProductNotFoundError } from "../../domain/product";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { read } from "./read";

const actor = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const input = { sku: "abc", name: "Kopi", price: 1000 };

test("returns the stored product", async () => {
  const products = inMemoryProductRepository();
  const product = await add(products, actor, input);
  expect(await read(products, actor, product.id)).toEqual(product);
});

test("does not find an unknown or a soft-deleted product", async () => {
  const products = inMemoryProductRepository();
  const product = await add(products, actor, input);
  const deleted = { ...product, id: Bun.randomUUIDv7(), sku: "x" };
  await products.add({ ...deleted, deletedAt: new Date() });

  for (const id of [crypto.randomUUID(), deleted.id])
    await expect(read(products, actor, id)).rejects.toThrow(
      ProductNotFoundError,
    );
});

test("refuses a Role without the Privilege", async () => {
  const guest = { ...actor, role: "guest" };
  const products = inMemoryProductRepository();
  await expect(read(products, guest, crypto.randomUUID())).rejects.toThrow(
    ForbiddenError,
  );
});
