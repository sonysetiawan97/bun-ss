import type { Fields, ListQuery } from "./index.ts";

const quoted = (column: string) => `"${column.replaceAll('"', '""')}"`;

/**
 * The end of a PostgreSQL `SELECT`: order and page. Its parameters start at `$1`.
 * The table needs an `id` column, which makes the order stable.
 */
export function toSql(
  fields: Fields,
  { sort, page, limit }: ListQuery,
): { text: string; params: number[] } {
  const order = sort.map(({ field, direction }) => {
    const { column, type } = fields[field]!;
    const value =
      type === "string" ? `lower(${quoted(column)})` : quoted(column);
    return `${value} ${direction === "desc" ? "DESC" : "ASC"} NULLS LAST`;
  });
  order.push(`"id" ${sort.at(-1)?.direction === "desc" ? "DESC" : "ASC"}`);
  return {
    text: `ORDER BY ${order.join(", ")} LIMIT $1 OFFSET $2`,
    params: [limit, (page - 1) * limit],
  };
}
