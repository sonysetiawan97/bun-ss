import type { Field, Fields, Filter, ListQuery } from "./index.ts";

const quoted = (column: string) => `"${column.replaceAll('"', '""')}"`;

// A value goes to PostgreSQL as text and is cast there, so that the driver does not convert it.
const casts: Partial<Record<Field["type"], string>> = {
  number: "::text::numeric",
  date: "::text::timestamptz",
  id: "::text::uuid",
  boolean: "::text::boolean",
};

const comparisons = {
  eq: "=",
  neq: "<>",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
};

/** `%`, `_` and `\` as ordinary characters in a `LIKE` pattern. */
const literal = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const patterns = {
  contains: (value: string) => `%${literal(value)}%`,
  startsWith: (value: string) => `${literal(value)}%`,
  endsWith: (value: string) => `%${literal(value)}`,
};

/** One condition. `add` takes a value and gives its placeholder. */
function condition(
  { column, type }: Field,
  { operator, values }: Filter,
  add: (value: string) => string,
) {
  const name = quoted(column);
  const given = (value: string) => `${add(value)}${casts[type] ?? ""}`;
  switch (operator) {
    case "isNull":
      return `${name} IS ${values[0] === "true" ? "" : "NOT "}NULL`;
    case "in":
    case "nin": {
      const list = values.map(given).join(", ");
      return `${name} ${operator === "in" ? "IN" : "NOT IN"} (${list})`;
    }
    case "contains":
    case "startsWith":
    case "endsWith":
      return `${name} ILIKE ${add(patterns[operator](values[0]!))}`;
    default:
      return `${name} ${comparisons[operator]} ${given(values[0]!)}`;
  }
}

/**
 * The parts of a PostgreSQL `SELECT`. Put `where.text` after `WHERE`, where it may follow conditions
 * of your own that take no parameters, then `text`: the order and page. Parameters start at `$1`.
 * `where` alone, with its own `params`, is for counting the records.
 * The table needs an `id` column, which makes the order stable.
 */
export function toSql(
  fields: Fields,
  { filters, sort, page, limit }: ListQuery,
): {
  where: { text: string; params: string[] };
  text: string;
  params: (string | number)[];
} {
  const values: string[] = [];
  const add = (value: string) => `$${values.push(value)}`;
  const conditions = filters.map((filter) =>
    condition(fields[filter.field]!, filter, add),
  );

  const order = sort.map(({ field, direction }) => {
    const { column, type } = fields[field]!;
    const value =
      type === "string" ? `lower(${quoted(column)})` : quoted(column);
    return `${value} ${direction === "desc" ? "DESC" : "ASC"} NULLS LAST`;
  });
  order.push(`"id" ${sort.at(-1)?.direction === "desc" ? "DESC" : "ASC"}`);
  return {
    where: { text: conditions.join(" AND ") || "TRUE", params: values },
    text: `ORDER BY ${order.join(", ")} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    params: [...values, limit, (page - 1) * limit],
  };
}
