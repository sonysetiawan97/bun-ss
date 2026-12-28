/** Columns are `snake_case` in the database and `camelCase` in code. */
export function openDatabase(url: string | undefined) {
  if (!url) throw new Error("DATABASE_URL must be set to a PostgreSQL URL");
  return new Bun.SQL({ url, transform: Bun.SQL.camel });
}
