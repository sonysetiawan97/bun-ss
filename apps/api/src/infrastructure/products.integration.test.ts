import { afterAll, expect, test } from "bun:test";
import { checkContract } from "./contract-check";
import { openDatabase } from "./database/database";
import { productRepository } from "./database/products";
import { appRoutes, createApi } from "./routes";
import { signToken, userId, verify } from "./test-token";

// `bun run test:integration` starts PostgreSQL and builds this database from the migrations.
const sql = openDatabase(process.env.DATABASE_URL);
const server = Bun.serve({
  port: 0,
  ...createApi(verify, appRoutes(productRepository(sql))),
});
afterAll(async () => {
  server.stop(true);
  await sql.close();
});

const headers = { Authorization: `Bearer ${await signToken()}` };
const add = (body: object) =>
  fetch(new URL("/products", server.url), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
const read = (id: string) =>
  fetch(new URL(`/products/${id}`, server.url), { headers });
const newInput = (fields: object = {}) => ({
  sku: crypto.randomUUID(),
  name: "Kopi",
  price: 25000,
  ...fields,
});
const meta = { requestId: expect.any(String) };

interface Stored {
  data: Record<string, unknown> & { id: string; createdAt: string };
  meta?: unknown;
}

test("Add stores a draft with its Audit Fields, and Read gives it back", async () => {
  const input = newInput();
  const before = Date.now();
  const res = await add(input);
  expect(res.status).toBe(201);
  const added = (await checkContract(res, "POST", "/products")) as Stored;
  expect(added).toEqual({
    data: {
      ...input,
      id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-7/),
      status: "draft",
      createdAt: expect.any(String),
      createdBy: userId,
      updatedAt: added.data.createdAt,
      updatedBy: userId,
      deletedAt: null,
      deletedBy: null,
    },
    meta,
  });
  expect(Date.parse(added.data.createdAt)).toBeGreaterThanOrEqual(before);

  const found = await read(added.data.id);
  expect(found.status).toBe(200);
  expect(await checkContract(found, "GET", "/products/{id}")).toEqual({
    data: added.data,
    meta,
  });
});

test("a taken sku answers 409, and letter case makes it another sku", async () => {
  const sku = `abc-${crypto.randomUUID()}`;
  expect((await add(newInput({ sku }))).status).toBe(201);
  expect((await add(newInput({ sku: sku.toUpperCase() }))).status).toBe(201);

  const res = await add(newInput({ sku }));
  expect(res.status).toBe(409);
  expect(await checkContract(res, "POST", "/products")).toMatchObject({
    error: { code: "CONFLICT" },
  });
});

test("a price beyond 32 bits comes back as the same number", async () => {
  const price = 5_000_000_000;
  const res = await add(newInput({ price, status: "active" }));
  const added = (await res.json()) as Stored;
  expect(added).toMatchObject({ data: { price, status: "active" } });
  expect(await (await read(added.data.id)).json()).toMatchObject({
    data: { price },
  });
});

test("Read of an unknown product answers 404", async () => {
  const res = await read(Bun.randomUUIDv7());
  expect(res.status).toBe(404);
  expect(await checkContract(res, "GET", "/products/{id}")).toMatchObject({
    error: { code: "NOT_FOUND" },
  });
});

test.each([
  [{ sku: "" }, "sku"],
  [{ name: "a\0b" }, "name"],
  [{ price: 1.5 }, "price"],
  [{ price: -1 }, "price"],
  [{ status: "gone" }, "status"],
])("Add rejects %j", async (fields, field) => {
  const res = await add(newInput(fields));
  expect(res.status).toBe(400);
  expect(await checkContract(res, "POST", "/products")).toMatchObject({
    error: { code: "VALIDATION_ERROR", details: [{ field }] },
  });
});
