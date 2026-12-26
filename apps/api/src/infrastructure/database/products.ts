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

/** What List knows about a product. */
export const productFields: Fields = {
  sku: { type: "string", column: "sku", sort: true, filter: true },
  name: { type: "string", column: "name", sort: true, filter: true },
  price: { type: "number", column: "price", sort: true, filter: true },
  status: {
    type: "enum",
    column: "status",
    values: productStatuses,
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
      const { where, text, params } = toSql(productFields, query);
      const from = `FROM products WHERE deleted_at IS NULL AND ${where.text}`;
      const rows: Row[] = await sql.unsafe(`SELECT * ${from} ${text}`, params);
      const [{ count }] = await sql.unsafe(
        `SELECT count(*) ${from}`,
        where.params,
      );
      return { products: rows.map(toProduct), total: Number(count) };
    },
  };
}
