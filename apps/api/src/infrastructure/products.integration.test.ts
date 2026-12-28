import { afterAll, beforeAll, expect, test } from "bun:test";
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
/** Sends a request and checks every answer against the API Contract. */
async function send(
  method: string,
  path: string,
  {
    template = path,
    auth = headers,
    body,
  }: {
    template?: string;
    auth?: { Authorization: string };
    body?: object;
  } = {},
) {
  const res = await fetch(new URL(path, server.url), {
    method,
    headers: auth,
    body: body && JSON.stringify(body),
  });
  await checkContract(res.clone(), method, template);
  return res;
}
const add = (body: object, auth = headers) =>
  send("POST", "/products", { auth, body });
const read = (id: string) =>
  send("GET", `/products/${id}`, { template: "/products/{id}" });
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
  const added = (await res.json()) as Stored;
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
  expect(await found.json()).toEqual({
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
  expect(await res.json()).toMatchObject({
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
  expect(await res.json()).toMatchObject({
    error: { code: "NOT_FOUND" },
  });
});

const list = (query: string, auth = headers) =>
  send("GET", `/products?${query}`, { template: "/products", auth });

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
  return (await res.json()) as Listed;
}

/** Three products, stored in this order. */
async function addThree() {
  for (const name of ["first", "second", "third"]) {
    await add(newInput({ name }));
    // Audit Fields hold milliseconds, so this keeps the times apart.
    await Bun.sleep(2);
  }
}

test("List gives the newest product first", async () => {
  await addThree();
  expect((await listed("limit=2")).data.map((p) => p.name)).toEqual([
    "third",
    "second",
  ]);
});

test("List cuts the products into pages and counts them", async () => {
  await addThree();
  expect((await listed("limit=2&page=2")).data[0]!.name).toBe("first");
  const { pagination } = (await listed("limit=2")).meta;
  expect(pagination).toMatchObject({
    page: 1,
    limit: 2,
    totalPages: Math.ceil(pagination.total / 2),
  });
});

test("List gives page 1 of 20 without parameters", async () => {
  expect((await listed("")).meta.pagination).toMatchObject({
    page: 1,
    limit: 20,
  });
});

test("List past the last page is empty, with the same total", async () => {
  await add(newInput());
  const { total } = (await listed("")).meta.pagination;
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
  expect(await res.json()).toMatchObject({
    error: { code: "INVALID_QUERY", details: [{ field }] },
  });
});

test.each([
  [{ sku: "" }, "sku"],
  [{ name: "a\0b" }, "name"],
  [{ price: 1.5 }, "price"],
  [{ price: -1 }, "price"],
  [{ status: "gone" }, "status"],
  [{ createdBy: crypto.randomUUID() }, "body"],
  [{ nope: 1 }, "body"],
])("Add rejects %j", async (fields, field) => {
  const res = await add(newInput(fields));
  expect(res.status).toBe(400);
  expect(await res.json()).toMatchObject({
    error: { code: "VALIDATION_ERROR", details: [{ field }] },
  });
});

// A new user, whose `createdBy` keeps these products apart from those of the other tests.
const recipeUser = crypto.randomUUID();
const mine = `filter[createdBy][eq]=${recipeUser}`;
beforeAll(async () => {
  const token = await signToken("user", "1m", recipeUser);
  for (const [name, price, status] of [
    ["b Kopi", 1000, "active"],
    ["a kopi", 1000, "draft"],
    ["Teh", 5000, "active"],
    ["Susu", 9000, "sold"],
  ] as const) {
    const res = await add(newInput({ name, price, status }), {
      Authorization: `Bearer ${token}`,
    });
    expect(res.status).toBe(201);
    // Audit Fields hold milliseconds, so this keeps the times apart.
    await Bun.sleep(2);
  }
});

const year = new Date().getUTCFullYear();
test.each([
  [
    "price range",
    "filter[price][gte]=1000&filter[price][lte]=5000",
    ["Teh", "a kopi", "b Kopi"],
  ],
  [
    "one period",
    `filter[createdAt][gte]=${year}-01-01T00:00:00Z&filter[createdAt][lt]=${year + 1}-01-01T00:00:00Z`,
    ["Susu", "Teh", "a kopi", "b Kopi"],
  ],
  ["newest first", "sort=-createdAt", ["Susu", "Teh", "a kopi", "b Kopi"]],
  [
    "cheapest, then name",
    "sort=price,name",
    ["a kopi", "b Kopi", "Teh", "Susu"],
  ],
  [
    "combined",
    "filter[status][eq]=active&filter[name][contains]=kopi&sort=-createdAt",
    ["b Kopi"],
  ],
])("the recipe works: %s", async (_, query, names) => {
  const { data } = await listed(`${mine}&${query}`);
  expect(data.map((p) => p.name)).toEqual(names);
});

test("the total counts the filtered products only", async () => {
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
  expect(await res.json()).toMatchObject({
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
  send("PATCH", `/products/${id}`, { template: "/products/{id}", auth, body });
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
  const updated = (await res.json()) as Stored;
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

test("Update takes the product's own sku", async () => {
  const { data: added } = await addStored();
  expect((await patch(added.id, { sku: added.sku })).status).toBe(200);
});

test("Update answers 409 to the sku of another product, and changes nothing", async () => {
  const { data: taken } = await addStored();
  const { data: added } = await addStored();
  const res = await patch(added.id, { sku: taken.sku, name: "Teh" });
  expect(res.status).toBe(409);
  expect(await res.json()).toMatchObject({ error: { code: "CONFLICT" } });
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
  expect(await res.json()).toMatchObject({
    error: { code: "VALIDATION_ERROR", details: [{ field }] },
  });
  expect(await (await read(added.id)).json()).toMatchObject({ data: added });
});

test("Update of an unknown product answers 404", async () => {
  const res = await patch(Bun.randomUUIDv7(), { name: "Teh" });
  expect(res.status).toBe(404);
  expect(await res.json()).toMatchObject({
    error: { code: "NOT_FOUND" },
  });
});

const callProduct = async (
  method: "DELETE" | "POST",
  path: "" | "/restore" | "/permanent",
  id: string,
  role = "admin",
) => {
  const res = await send(method, `/products/${id}${path}`, {
    template: `/products/{id}${path}`,
    auth: { Authorization: `Bearer ${await signToken(role)}` },
  });
  return { status: res.status, body: await res.json() };
};
const softDelete = (id: string, role = "user") =>
  callProduct("DELETE", "", id, role);
const restore = (id: string, role?: string) =>
  callProduct("POST", "/restore", id, role);
const hardDelete = (id: string, role?: string) =>
  callProduct("DELETE", "/permanent", id, role);

const notFound = { status: 404, body: { error: { code: "NOT_FOUND" } } };
const conflict = { status: 409, body: { error: { code: "CONFLICT" } } };

test("Soft Delete hides the product", async () => {
  const { data: added } = await addStored();
  const bySku = `filter[sku][eq]=${added.sku}`;

  const res = await softDelete(added.id);
  expect(res).toMatchObject({
    status: 200,
    body: {
      data: { ...added, deletedAt: expect.any(String), deletedBy: userId },
    },
  });

  expect((await listed(bySku)).data).toEqual([]);
  expect((await read(added.id)).status).toBe(404);
  expect((await patch(added.id, { name: "Teh" })).status).toBe(404);
  expect(await softDelete(added.id)).toMatchObject(notFound);
});

test("the sku of a soft-deleted product stays taken", async () => {
  const { data: added } = await addStored();
  await softDelete(added.id);
  expect((await add(newInput({ sku: added.sku }))).status).toBe(409);
});

test.each(["true", "1"])(
  "List with deleted=%s gives only soft-deleted products to an admin",
  async (deleted) => {
    const { data: gone } = await addStored();
    const { data: kept } = await addStored();
    await softDelete(gone.id);
    const skus = `filter[sku][in]=${gone.sku},${kept.sku}`;
    const query = `${skus}&deleted=${deleted}`;

    const res = await list(query, {
      Authorization: `Bearer ${await signToken("admin")}`,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      data: [{ id: gone.id }],
      meta: { pagination: { total: 1 } },
    });

    const refused = await list(query);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  },
);

test.each(["false", "0"])(
  "List with deleted=%s gives the products that are not deleted",
  async (deleted) => {
    const { data: gone } = await addStored();
    const { data: kept } = await addStored();
    await softDelete(gone.id);
    const found = await listed(
      `filter[sku][in]=${gone.sku},${kept.sku}&deleted=${deleted}`,
    );
    expect(found.data).toEqual([kept] as never);
  },
);

test.each(["deleted=yes", "deleted=TRUE", "deleted=1&deleted=1"])(
  "List rejects %s",
  async (query) => {
    const res = await list(`${query}&limit=0`);
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: { code: string; details: { field: string }[] };
    };
    expect(body.error.code).toBe("INVALID_QUERY");
    expect(body.error.details.map((d) => d.field).sort()).toEqual([
      "deleted",
      "limit",
    ]);
  },
);

test("Restore clears the deletion, and the product is readable again", async () => {
  const { data: added } = await addStored();
  await softDelete(added.id);

  expect(await restore(added.id)).toMatchObject({
    status: 200,
    body: { data: added },
  });
  const found = await read(added.id);
  expect(found.status).toBe(200);
  expect(await found.json()).toMatchObject({ data: added });
});

test("Hard Delete removes the row and answers with its id", async () => {
  const { data: added } = await addStored();
  await softDelete(added.id);

  expect(await hardDelete(added.id)).toEqual({
    status: 200,
    body: { data: { id: added.id }, meta },
  });
  expect(await restore(added.id)).toMatchObject(notFound);
  expect((await add(newInput({ sku: added.sku }))).status).toBe(201);
});

test.each([restore, hardDelete])(
  "%p answers 409 on a product that is not soft-deleted, and 404 on an unknown one",
  async (operation) => {
    const { data: added } = await addStored();
    expect(await operation(added.id)).toMatchObject(conflict);
    expect(await operation(Bun.randomUUIDv7())).toMatchObject(notFound);
    expect((await read(added.id)).status).toBe(200);
  },
);

test.each([restore, hardDelete])(
  "%p answers 403 to a user",
  async (operation) => {
    const { data: added } = await addStored();
    await softDelete(added.id);
    expect(await operation(added.id, "user")).toMatchObject({
      status: 403,
      body: { error: { code: "FORBIDDEN" } },
    });
  },
);
