import { ForbiddenError } from "@ss/auth";
import { expect, test } from "bun:test";
import {
  ProductNotDeletedError,
  ProductNotFoundError,
} from "../../domain/product";
import { add } from "./add";
import { inMemoryProductRepository } from "./in-memory-product-repository";
import { read } from "./read";
import { restore } from "./restore";
import { softDelete } from "./soft-delete";

const user = { id: crypto.randomUUID(), role: "user", sessionId: "s" };
const admin = { ...user, id: crypto.randomUUID(), role: "admin" };
const input = { sku: "abc", name: "Kopi", price: 1000 };

test("clears the deletion Audit Fields", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, user, input);
  await softDelete(products, user, added.id);

  expect(await restore(products, admin, added.id)).toEqual(added);
  expect(await read(products, user, added.id)).toEqual(added);
});

test("refuses a product that is not soft-deleted, and keeps it", async () => {
  const products = inMemoryProductRepository();
  const added = await add(products, user, input);
  await expect(restore(products, admin, added.id)).rejects.toThrow(
    ProductNotDeletedError,
  );
  expect(await read(products, user, added.id)).toEqual(added);
});

test("does not find an unknown product", async () => {
  await expect(
    restore(inMemoryProductRepository(), admin, crypto.randomUUID()),
  ).rejects.toThrow(ProductNotFoundError);
});

test("refuses a Role without the Privilege", async () => {
  await expect(
    restore(inMemoryProductRepository(), user, crypto.randomUUID()),
  ).rejects.toThrow(ForbiddenError);
});
