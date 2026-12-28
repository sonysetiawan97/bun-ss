import { SQL } from "bun";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { parseQuery, type Fields } from "./index.ts";
import { toSql } from "./sql.ts";

// One connection, so that the temporary table stays visible.
const sql = new SQL({ url: process.env.DATABASE_URL, max: 1 });
const fields: Fields = {
  name: { type: "string", column: "Item Name", sort: true },
  price: { type: "number", column: "price", sort: true },
};

beforeAll(async () => {
  await sql`CREATE TEMP TABLE items (id int, "Item Name" text COLLATE "C", price int)`;
  await sql`INSERT INTO items VALUES
    (1, 'b', 20), (2, 'A', NULL), (3, 'a', 10), (4, NULL, 10), (5, 'C', 20)`;
});
afterAll(() => sql.close());

async function ids(params: Record<string, string>) {
  const parsed = parseQuery(fields, params);
  if (!("data" in parsed)) throw new Error("query was rejected");
  const { text, params: values } = toSql(fields, parsed.data);
  const rows = await sql.unsafe(`SELECT id FROM items ${text}`, values);
  return rows.map((row: { id: number }) => row.id);
}

// `id` breaks ties in the direction of the last field.
test.each([
  ["name", [2, 3, 1, 5, 4]],
  ["-name", [5, 1, 3, 2, 4]],
  ["price", [3, 4, 1, 5, 2]],
  ["-price", [5, 1, 4, 3, 2]],
  ["price,-name", [3, 4, 5, 1, 2]],
  ["-price,name", [1, 5, 3, 4, 2]],
])("sort=%s ignores letter case and puts NULL last", async (sort, expected) => {
  expect(await ids({ sort })).toEqual(expected);
  expect(await ids({ sort })).toEqual(expected);
});

test("page and limit cut the sorted records", async () => {
  expect(await ids({ sort: "name", limit: "2", page: "2" })).toEqual([1, 5]);
  expect(await ids({ sort: "name", limit: "2", page: "4" })).toEqual([]);
});

test("without any Sort field the order is by id", async () => {
  expect(await ids({})).toEqual([1, 2, 3, 4, 5]);
});

const things: Fields = {
  name: { type: "string", column: "name", filter: true },
  price: { type: "number", column: "price", filter: true },
  kind: { type: "enum", column: "kind", filter: true },
  at: { type: "date", column: "at", filter: true },
  owner: { type: "id", column: "owner", filter: true },
  done: { type: "boolean", column: "done", filter: true },
};
const owner = "01900000-0000-7000-8000-000000000001";
const other = "01900000-0000-7000-8000-000000000002";

async function matching(params: Record<string, string>) {
  const parsed = parseQuery(things, params);
  if (!("data" in parsed)) throw new Error(JSON.stringify(parsed.errors));
  const { where, text, params: values } = toSql(things, parsed.data);
  const rows = await sql.unsafe(
    `SELECT id FROM things WHERE ${where.text} ${text}`,
    values,
  );
  const [{ count }] = await sql.unsafe(
    `SELECT count(*) FROM things WHERE ${where.text}`,
    where.params,
  );
  if (params.page === undefined) expect(Number(count)).toBe(rows.length);
  return rows.map((row: { id: number }) => row.id);
}

describe("Filters", () => {
  beforeAll(async () => {
    await sql`CREATE TEMP TABLE things (id int, name text, price bigint, kind text,
      at timestamptz(3), owner uuid, done boolean)`;
    await sql`INSERT INTO things VALUES
      (1, 'Kopi Susu', 10, 'a', '2026-12-01T00:00:00Z', ${owner}, true),
      (2, 'kopi', 20, 'b', '2026-12-31T23:59:59.999Z', ${other}, false),
      (3, ${"100%_\\"}, 30, 'c', '2027-01-01T00:00:00Z', ${owner}, false),
      (4, NULL, NULL, NULL, NULL, NULL, NULL),
      (5, '100ab', 5000000000, 'a', '2026-11-30T23:00:00Z', ${other}, true)`;
  });

  test.each<[string, string, number[]]>([
    ["name][eq", "kopi", [2]],
    ["name][eq", "KOPI", []],
    ["name][neq", "kopi", [1, 3, 5]],
    ["price][gt", "20", [3, 5]],
    ["price][gte", "20", [2, 3, 5]],
    ["price][lt", "20", [1]],
    ["price][lte", "20", [1, 2]],
    ["price][lt", "20.5", [1, 2]],
    ["price][eq", "5000000000", [5]],
    ["price][in", "10,30", [1, 3]],
    ["kind][in", "a,b", [1, 2, 5]],
    ["kind][nin", "a,b", [3]],
    ["name][contains", "OPI", [1, 2]],
    ["name][contains", "%", [3]],
    ["name][contains", "_", [3]],
    ["name][contains", "\\", [3]],
    ["name][startsWith", "KO", [1, 2]],
    ["name][startsWith", "100%", [3]],
    ["name][startsWith", "100_", []],
    ["name][endsWith", "susu", [1]],
    ["name][endsWith", "_\\", [3]],
    ["name][isNull", "true", [4]],
    ["name][isNull", "0", [1, 2, 3, 5]],
    ["at][eq", "2026-12-01T07:00:00+07:00", [1]],
    ["at][gte", "2027-01-01", [3]],
    ["at][in", "2026-12-01,2027-01-01", [1, 3]],
    ["owner][eq", owner, [1, 3]],
    ["owner][neq", owner, [2, 5]],
    ["owner][nin", owner, [2, 5]],
    ["done][eq", "true", [1, 5]],
    ["done][eq", "false", [2, 3]],
    ["done][neq", "1", [2, 3]],
    ["name][eq", "' OR 1=1 --", []],
    ["name][contains", "'; DROP TABLE things; --", []],
  ])("filter[%s]=%s", async (key, value, expected) => {
    expect(await matching({ [`filter[${key}]`]: value })).toEqual(expected);
  });

  test("all must hold, and they combine with pagination", async () => {
    const both = { "filter[price][gte]": "20", "filter[price][lte]": "30" };
    expect(await matching(both)).toEqual([2, 3]);
    expect(await matching({ ...both, limit: "1", page: "3" })).toEqual([]);
  });
});
