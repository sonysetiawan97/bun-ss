import type { ProductRepository } from "../../application/products/product-repository";
import { SkuTakenError, type Product } from "../../domain/product";

// `Bun.sql` returns a `BIGINT` as a string.
type Row = Omit<Product, "price"> & { price: string };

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
      return row && { ...row, price: Number(row.price) };
    },
  };
}
