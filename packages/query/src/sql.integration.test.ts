import { SQL } from "bun";
import { afterAll, beforeAll, expect, test } from "bun:test";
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
