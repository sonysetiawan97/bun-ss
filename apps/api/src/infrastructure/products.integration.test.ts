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

const list = (query: string) =>
  fetch(new URL(`/products?${query}`, server.url), { headers });

interface Listed {
  data: { name: string; price: number }[];
  meta: {
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

async function listed(query: string) {
  const res = await list(query);
  expect(res.status).toBe(200);
  return (await checkContract(res, "GET", "/products")) as Listed;
}

test("List gives the newest product first, page by page", async () => {
  const names = ["first", "second", "third"];
  for (const name of names) {
    await add(newInput({ name }));
    // Audit Fields hold milliseconds, so this keeps the times apart.
    await Bun.sleep(2);
  }

  const one = await listed("limit=2");
  expect(one.data.map((p) => p.name)).toEqual(["third", "second"]);
  const { total } = one.meta.pagination;
  expect(one.meta.pagination).toEqual({
    page: 1,
    limit: 2,
    total,
    totalPages: Math.ceil(total / 2),
  });
  expect((await listed("limit=2&page=2")).data[0]!.name).toBe("first");
  expect((await listed("")).meta.pagination).toMatchObject({
    page: 1,
    limit: 20,
  });

  const past = await listed(`page=${total + 1}`);
  expect(past.data).toEqual([]);
  expect(past.meta.pagination.total).toBe(total);
});

test("List sorts by several fields in both directions", async () => {
  // Prices above every other test's, so that these come first under `-price`.
  const top = 8_000_000_000_000;
  for (const [name, price] of [
    ["b", top + 1],
    ["A", top + 1],
    ["c", top + 2],
  ] as const)
    await add(newInput({ name, price }));

  const names = async (query: string) =>
    (await listed(query)).data.map((p) => p.name);
  expect(await names("sort=-price,name&limit=3")).toEqual(["c", "A", "b"]);
  expect(await names("sort=-price,-name&limit=3")).toEqual(["c", "b", "A"]);
});

test.each(["sku", "name", "price", "status", "createdAt", "updatedAt"])(
  "List can sort by %s",
  async (field) => {
    await listed(`sort=${field},-${field}`);
  },
);

test.each([
  ["sort=createdBy", "sort"],
  ["sort=id", "sort"],
  ["page=0", "page"],
  ["limit=101", "limit"],
  ["limit=1&limit=2", "limit"],
])("List rejects %s", async (query, field) => {
  const res = await list(query);
  expect(res.status).toBe(400);
  expect(await checkContract(res, "GET", "/products")).toMatchObject({
    error: { code: "INVALID_QUERY", details: [{ field }] },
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

test("every recipe works, and total counts the filtered products only", async () => {
  // A new user, whose `createdBy` keeps these products apart from those of the other tests.
  const actor = crypto.randomUUID();
  const mine = `filter[createdBy][eq]=${actor}`;
  const token = await signToken("user", "1m", actor);
  for (const [name, price, status] of [
    ["b Kopi", 1000, "active"],
    ["a kopi", 1000, "draft"],
    ["Teh", 5000, "active"],
    ["Susu", 9000, "sold"],
  ] as const) {
    const res = await fetch(new URL("/products", server.url), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(newInput({ name, price, status })),
    });
    expect(res.status).toBe(201);
    // Audit Fields hold milliseconds, so this keeps the times apart.
    await Bun.sleep(2);
  }
  const names = async (query: string) =>
    (await listed(`${mine}&${query}`)).data.map((p) => p.name);

  expect(
    await names("filter[price][gte]=1000&filter[price][lte]=5000"),
  ).toEqual(["Teh", "a kopi", "b Kopi"]);
  const year = new Date().getUTCFullYear();
  expect(
    await names(
      `filter[createdAt][gte]=${year}-01-01T00:00:00Z&filter[createdAt][lt]=${year + 1}-01-01T00:00:00Z`,
    ),
  ).toHaveLength(4);
  expect(await names("sort=-createdAt")).toEqual([
    "Susu",
    "Teh",
    "a kopi",
    "b Kopi",
  ]);
  expect(await names("sort=price,name")).toEqual([
    "a kopi",
    "b Kopi",
    "Teh",
    "Susu",
  ]);
  expect(
    await names(
      "filter[status][eq]=active&filter[name][contains]=kopi&sort=-createdAt",
    ),
  ).toEqual(["b Kopi"]);

  const page = await listed(`${mine}&filter[status][neq]=sold&limit=2`);
  expect(page.meta.pagination).toEqual({
    page: 1,
    limit: 2,
    total: 3,
    totalPages: 2,
  });
});

test.each(["sku", "name"])(
  "List takes SQL in a %s Filter as plain text",
  async (field) => {
    const value = encodeURIComponent("' OR '1'='1");
    const found = await listed(`filter[${field}][eq]=${value}`);
    expect(found.meta.pagination.total).toBe(0);
  },
);

test.each([
  ["filter[nope][eq]=1", "filter[nope][eq]"],
  ["filter[price][contains]=1", "filter[price][contains]"],
  ["filter[price][gte]=cheap", "filter[price][gte]"],
  ["filter[status][eq]=draft&filter[status][eq]=sold", "filter[status][eq]"],
  ["filter[status]=active", "filter[status]"],
])("List rejects %s", async (query, field) => {
  const res = await list(query);
  expect(res.status).toBe(400);
  expect(await checkContract(res, "GET", "/products")).toMatchObject({
    error: { code: "INVALID_QUERY", details: [{ field }] },
  });
});

test("List reports several wrong parameters together", async () => {
  const res = await list("filter[nope][eq]=1&filter[price][eq]=x&limit=0");
  const { error } = (await res.json()) as {
    error: { code: string; details: { field: string }[] };
  };
  expect(error.code).toBe("INVALID_QUERY");
  expect(error.details.map((d) => d.field).sort()).toEqual([
    "filter[nope][eq]",
    "filter[price][eq]",
    "limit",
  ]);
});

const patch = (id: string, body: object, auth = headers) =>
  fetch(new URL(`/products/${id}`, server.url), {
    method: "PATCH",
    headers: auth,
    body: JSON.stringify(body),
  });
const addStored = async (fields: object = {}) =>
  (await (await add(newInput(fields))).json()) as Stored;

test("Update changes the sent fields and the update Audit Fields only", async () => {
  const { data: added } = await addStored();
  const actor = crypto.randomUUID();
  // Audit Fields hold milliseconds, so this keeps the times apart.
  await Bun.sleep(2);

  const res = await patch(
    added.id,
    { price: 30000, status: "sold" },
    { Authorization: `Bearer ${await signToken("user", "1m", actor)}` },
  );
  expect(res.status).toBe(200);
  const updated = (await checkContract(
    res,
    "PATCH",
    "/products/{id}",
  )) as Stored;
  expect(updated).toEqual({
    data: {
      ...added,
      price: 30000,
      status: "sold",
      updatedAt: expect.any(String),
      updatedBy: actor,
    },
    meta,
  });
  expect(Date.parse(updated.data.updatedAt as string)).toBeGreaterThan(
    Date.parse(added.createdAt),
  );
  expect(await (await read(added.id)).json()).toMatchObject({
    data: updated.data,
  });
});

test("Update takes the product's own sku, but answers 409 to another's", async () => {
  const { data: taken } = await addStored();
  const { data: added } = await addStored();
  expect((await patch(added.id, { sku: added.sku })).status).toBe(200);

  const res = await patch(added.id, { sku: taken.sku, name: "Teh" });
  expect(res.status).toBe(409);
  expect(await checkContract(res, "PATCH", "/products/{id}")).toMatchObject({
    error: { code: "CONFLICT" },
  });
  expect(await (await read(added.id)).json()).toMatchObject({
    data: { sku: added.sku, name: added.name },
  });
});

test.each([
  [{ sku: "" }, "sku"],
  [{ name: null }, "name"],
  [{ price: -1 }, "price"],
  [{ status: "gone" }, "status"],
  [{ createdBy: crypto.randomUUID() }, "body"],
  [{ nope: 1 }, "body"],
])("Update rejects %j and changes nothing", async (fields, field) => {
  const { data: added } = await addStored();
  const res = await patch(added.id, { name: "Teh", ...fields });
  expect(res.status).toBe(400);
  expect(await checkContract(res, "PATCH", "/products/{id}")).toMatchObject({
    error: { code: "VALIDATION_ERROR", details: [{ field }] },
  });
  expect(await (await read(added.id)).json()).toMatchObject({ data: added });
});

test("Update of an unknown product answers 404", async () => {
  const res = await patch(Bun.randomUUIDv7(), { name: "Teh" });
  expect(res.status).toBe(404);
  expect(await checkContract(res, "PATCH", "/products/{id}")).toMatchObject({
    error: { code: "NOT_FOUND" },
  });
});
