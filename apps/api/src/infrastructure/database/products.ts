import type { Fields } from "@ss/query";
import { toSql } from "@ss/query/sql";
import type { ProductRepository } from "../../application/products/product-repository";
import { SkuTakenError, type Product } from "../../domain/product";

// `Bun.sql` returns a `BIGINT` as a string.
type Row = Omit<Product, "price"> & { price: string };

const toProduct = (row: Row): Product => ({
  ...row,
  price: Number(row.price),
});

/** What List knows about a product. */
export const productFields: Fields = {
  sku: { type: "string", column: "sku", sort: true },
  name: { type: "string", column: "name", sort: true },
  price: { type: "number", column: "price", sort: true },
  status: { type: "enum", column: "status", sort: true },
  createdAt: { type: "date", column: "created_at", sort: true },
  updatedAt: { type: "date", column: "updated_at", sort: true },
  createdBy: { type: "id", column: "created_by" },
};

export function productRepository(sql: Bun.SQL): ProductRepository {
  return {
    async add(product) {
      try {
        await sql`INSERT INTO products ${sql(product)}`;
      } catch (error) {
        // A unique violation. The `id` is new, so only the `sku` can be taken.
        if ((error as { errno?: unknown }).errno !== "23505") throw error;
        throw new SkuTakenError();
      }
    },
    async read(id) {
      const [row] = await sql<Row[]>`SELECT * FROM products WHERE id = ${id}`;
      return row && toProduct(row);
    },
    async list(query) {
      const { text, params } = toSql(productFields, query);
      const rows: Row[] = await sql.unsafe(
        `SELECT * FROM products WHERE deleted_at IS NULL ${text}`,
        params,
      );
      const [{ count }] =
        await sql`SELECT count(*) FROM products WHERE deleted_at IS NULL`;
      return { products: rows.map(toProduct), total: Number(count) };
    },
  };
}
