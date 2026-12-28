import type { Fields } from "@ss/query";
import { toSql } from "@ss/query/sql";
import type { ProductRepository } from "../../application/products/product-repository";
import {
  productStatuses,
  SkuTakenError,
  type Product,
} from "../../domain/product";

// `Bun.sql` returns a `BIGINT` as a string.
type Row = Omit<Product, "price"> & { price: string };

const toProduct = (row: Row): Product => ({
  ...row,
  price: Number(row.price),
});

/** Runs a write. The `id` never collides, so a unique violation means the `sku` is taken. */
async function uniqueSku<T>(write: PromiseLike<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if ((error as { errno?: unknown }).errno !== "23505") throw error;
    throw new SkuTakenError();
  }
}

/** What List knows about a product. */
export const productFields: Fields = {
  sku: { type: "string", column: "sku", sort: true, filter: true },
  name: { type: "string", column: "name", sort: true, filter: true },
  price: { type: "number", column: "price", sort: true, filter: true },
  status: {
    type: "enum",
    column: "status",
    allowed: productStatuses,
    sort: true,
    filter: true,
  },
  createdAt: { type: "date", column: "created_at", sort: true, filter: true },
  updatedAt: { type: "date", column: "updated_at", sort: true, filter: true },
  createdBy: { type: "id", column: "created_by", filter: true },
};

export function productRepository(sql: Bun.SQL): ProductRepository {
  return {
    async add(product) {
      await uniqueSku(sql`INSERT INTO products ${sql(product)}`);
    },
    async update(id, changes) {
      const [row] = await uniqueSku<Row[]>(sql`
        UPDATE products SET ${sql(changes)}
        WHERE id = ${id} AND deleted_at IS NULL
        RETURNING *`);
      return row && toProduct(row);
    },
    async read(id) {
      const [row] = await sql<Row[]>`SELECT * FROM products WHERE id = ${id}`;
      return row && toProduct(row);
    },
    async list(query) {
      const { where, text, params } = toSql(productFields, query);
      const deleted = query.deleted ? "IS NOT NULL" : "IS NULL";
      const from = `FROM products WHERE deleted_at ${deleted} AND ${where.text}`;
      const rows: Row[] = await sql.unsafe(`SELECT * ${from} ${text}`, params);
      const [{ count }] = await sql.unsafe(
        `SELECT count(*) ${from}`,
        where.params,
      );
      return { products: rows.map(toProduct), total: Number(count) };
    },
    async restore(id) {
      const [row] = await sql<Row[]>`
        UPDATE products SET deleted_at = NULL, deleted_by = NULL
        WHERE id = ${id} AND deleted_at IS NOT NULL
        RETURNING *`;
      return row && toProduct(row);
    },
    async hardDelete(id) {
      const rows = await sql`
        DELETE FROM products WHERE id = ${id} AND deleted_at IS NOT NULL
        RETURNING id`;
      return rows.length > 0;
    },
  };
}
