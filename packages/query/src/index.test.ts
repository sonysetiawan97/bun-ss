import { describe, expect, test } from "bun:test";
import { parseQuery, queryParameters, type Fields } from "./index.ts";
import { toSql } from "./sql.ts";

const fields: Fields = {
  name: { type: "string", column: "name", sort: true },
  price: { type: "number", column: "price", sort: true },
  createdAt: { type: "date", column: "created_at", sort: true },
  createdBy: { type: "id", column: "created_by" },
};

const newest = [{ field: "createdAt", direction: "desc" as const }];

test("without parameters: page 1 of 20, newest first", () => {
  expect(parseQuery(fields, {})).toEqual({
    data: { sort: newest, page: 1, limit: 20 },
  });
});

test("without a createdAt field there is no default Sort", () => {
  expect(parseQuery({}, {})).toEqual({
    data: { sort: [], page: 1, limit: 20 },
  });
});

test("Sort keeps the written order and direction, with page and limit", () => {
  expect(
    parseQuery(fields, { sort: "-price,name", page: "3", limit: "100" }),
  ).toEqual({
    data: {
      sort: [
        { field: "price", direction: "desc" },
        { field: "name", direction: "asc" },
      ],
      page: 3,
      limit: 100,
    },
  });
});

describe("rejects", () => {
  test.each([
    ["sort", "createdBy"],
    ["sort", "nope"],
    ["sort", "constructor"],
    ["sort", ""],
    ["sort", "name,"],
    ["sort", "--name"],
    ["sort", ["name", "price"]],
    ["page", "0"],
    ["page", "-1"],
    ["page", "1.5"],
    ["page", "1e2"],
    ["page", ""],
    ["page", "9".repeat(30)],
    ["page", ["1", "2"]],
    ["limit", "0"],
    ["limit", "101"],
    ["limit", "ten"],
  ])("%s=%j", (name, value) => {
    expect(parseQuery(fields, { [name]: value })).toEqual({
      errors: [{ field: name, message: expect.any(String) }],
    });
  });

  test("and reports every wrong parameter together", () => {
    const result = parseQuery(fields, { sort: "x", page: "0", limit: "0" });
    expect("errors" in result && result.errors.map((e) => e.field)).toEqual([
      "sort",
      "page",
      "limit",
    ]);
  });
});

test("describes its parameters, naming the sortable fields only", () => {
  const { sort, page, limit } = queryParameters(fields);
  expect(sort?.description).toContain("name, price, createdAt.");
  expect(sort?.description).not.toContain("createdBy");
  expect(page).toMatchObject({ type: "integer", minimum: 1, default: 1 });
  expect(limit).toMatchObject({ type: "integer", maximum: 100, default: 20 });
});

// The SQL itself is checked on PostgreSQL, in sql.integration.test.ts.
test("SQL takes limit and offset as parameters", () => {
  const sort = [{ field: "name", direction: "asc" as const }];
  expect(toSql(fields, { sort, page: 3, limit: 10 }).params).toEqual([10, 20]);
});
