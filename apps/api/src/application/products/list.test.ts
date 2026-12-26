import { ForbiddenError } from "@ss/auth";
import { expect, test } from "bun:test";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { list } from "./list";

const actor = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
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
