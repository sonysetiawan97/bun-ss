import { describe, expect, test } from "bun:test";
import {
  parseBoolean,
  parseQuery,
  queryParameters,
  type Fields,
} from "./index.ts";
import { toSql } from "./sql.ts";

const fields: Fields = {
  name: { type: "string", column: "name", sort: true },
  price: { type: "number", column: "price", sort: true, filter: true },
  createdAt: { type: "date", column: "created_at", sort: true, filter: true },
  createdBy: { type: "id", column: "created_by", filter: true },
  status: {
    type: "enum",
    column: "status",
    allowed: ["draft", "sold"],
    filter: true,
  },
  done: { type: "boolean", column: "done", filter: true },
  title: { type: "string", column: "title", filter: true },
  secret: { type: "string", column: "secret" },
};

const newest = [{ field: "createdAt", direction: "desc" as const }];

test("without parameters: page 1 of 20, newest first", () => {
  expect(parseQuery(fields, {})).toEqual({
    data: { filters: [], sort: newest, page: 1, limit: 20 },
  });
});

test("without a createdAt field there is no default Sort", () => {
  expect(parseQuery({}, {})).toEqual({
    data: { filters: [], sort: [], page: 1, limit: 20 },
  });
});

test("Sort keeps the written order and direction, with page and limit", () => {
  expect(
    parseQuery(fields, { sort: "-price,name", page: "3", limit: "100" }),
  ).toEqual({
    data: {
      filters: [],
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

test("Filters become plain data, with booleans and dates in one form", () => {
  const result = parseQuery(fields, {
    "filter[price][gte]": "-1.5",
    "filter[status][in]": "draft,sold",
    "filter[done][eq]": "1",
    "filter[title][isNull]": "false",
    "filter[createdAt][lt]": "2026-12-01",
    "filter[title][eq]": "a,b",
  });
  expect("data" in result && result.data.filters).toEqual([
    { field: "price", operator: "gte", values: ["-1.5"] },
    { field: "status", operator: "in", values: ["draft", "sold"] },
    { field: "done", operator: "eq", values: ["true"] },
    { field: "title", operator: "isNull", values: ["false"] },
    { field: "createdAt", operator: "lt", values: ["2026-12-01T00:00:00Z"] },
    { field: "title", operator: "eq", values: ["a,b"] },
  ]);
});

test.each(["2026-12-01T00:00Z", "2026-12-31T23:59:59.999+07:00", "2028-02-29"])(
  "accepts the date %s",
  (value) => {
    expect(
      parseQuery(fields, { "filter[createdAt][eq]": value }),
    ).toHaveProperty("data");
  },
);

describe("rejects the Filter", () => {
  test.each([
    ["filter", "x"],
    ["filter[price]", "1"],
    ["filter[price][eq][x]", "1"],
    ["filter[nope][eq]", "1"],
    ["filter[constructor][eq]", "1"],
    ["filter[secret][eq]", "1"],
    ["filter[price][like]", "1"],
    ["filter[price][contains]", "1"],
    ["filter[status][gt]", "draft"],
    ["filter[createdBy][startsWith]", "a"],
    ["filter[done][in]", "true"],
    ["filter[price][eq]", ""],
    ["filter[price][eq]", "1e3"],
    ["filter[price][eq]", "NaN"],
    ["filter[price][in]", "1,x"],
    ["filter[price][eq]", ["1", "2"]],
    ["filter[status][eq]", "Draft"],
    ["filter[status][nin]", "draft,gone"],
    ["filter[done][eq]", "yes"],
    ["filter[done][isNull]", ""],
    ["filter[createdBy][eq]", "abc"],
    ["filter[title][eq]", "a\0b"],
    ["filter[createdAt][eq]", "yesterday"],
    ["filter[createdAt][eq]", "2026-02-29"],
    ["filter[createdAt][eq]", "0000-01-01"],
    ["filter[createdAt][eq]", "2026-12-01T24:00:00Z"],
    ["filter[createdAt][eq]", "2026-12-01T00:00:00"],
    ["filter[createdAt][eq]", "2026-12-01T00:00:00 07:00"],
  ])("%s=%j", (name, value) => {
    expect(parseQuery(fields, { [name]: value })).toEqual({
      errors: [{ field: name, message: expect.any(String) }],
    });
  });

  test("and reports every mistake together", () => {
    const result = parseQuery(fields, {
      "filter[nope][eq]": "1",
      "filter[price][gte]": "x",
      page: "0",
    });
    expect("errors" in result && result.errors.map((e) => e.field)).toEqual([
      "filter[nope][eq]",
      "filter[price][gte]",
      "page",
    ]);
  });
});

test("describes the Filters of each filterable field by its type", () => {
  const parameters = queryParameters(fields);
  expect(parameters["filter[price][gte]"]).toEqual({ type: "number" });
  expect(parameters["filter[status][eq]"]).toEqual({
    type: "string",
    enum: ["draft", "sold"],
  });
  expect(parameters["filter[status][in]"]).toMatchObject({ type: "string" });
  expect(parameters["filter[title][isNull]"]).toEqual({ type: "boolean" });
  expect(parameters).toHaveProperty(["filter[title][contains]"]);
  expect(parameters).not.toHaveProperty(["filter[price][contains]"]);
  expect(parameters).not.toHaveProperty(["filter[secret][eq]"]);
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
  expect(
    toSql(fields, { filters: [], sort, page: 3, limit: 10 }).params,
  ).toEqual([10, 20]);
});

test("SQL gives every Filter value as a parameter, also for counting", () => {
  const given: Record<string, string> = {
    "filter[price][gt]": "987",
    "filter[title][contains]": "needle",
    "filter[title][startsWith]": "needle",
    "filter[title][endsWith]": "needle",
    "filter[status][nin]": "draft,sold",
    "filter[title][isNull]": "false",
  };
  const parsed = parseQuery(fields, given);
  if (!("data" in parsed)) throw new Error("query was rejected");
  const { where, params } = toSql(fields, parsed.data);
  expect(where.params).toEqual([
    "987",
    "%needle%",
    "needle%",
    "%needle",
    "draft",
    "sold",
  ]);
  expect(params).toEqual([...where.params, 20, 0]);
});

test.each([
  ["true", true],
  ["1", true],
  ["false", false],
  ["0", false],
])("the boolean parameter %p is %p", (value, parsed) => {
  expect(parseBoolean(value)).toBe(parsed);
});

test.each([["yes"], ["TRUE"], [""], ["constructor"], [["1", "1"]]])(
  "the boolean parameter %p is refused with a message",
  (value) => {
    expect(parseBoolean(value)).toStartWith("Must be ");
  },
);
