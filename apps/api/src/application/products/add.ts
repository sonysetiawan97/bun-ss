import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import type { Product, ProductStatus } from "../../domain/product";
import type { ProductRepository } from "./product-repository";

export interface NewProduct {
  sku: string;
  name: string;
  price: number;
  status?: ProductStatus;
}

export async function add(
  products: ProductRepository,
  actor: Actor,
  { sku, name, price, status = "draft" }: NewProduct,
): Promise<Product> {
  checkPrivilege(privilegesByRole, actor.role, "products:add");
  const now = new Date();
  const product: Product = {
    id: Bun.randomUUIDv7(),
    sku,
    name,
    price,
    status,
    createdAt: now,
    createdBy: actor.id,
    updatedAt: now,
    updatedBy: actor.id,
    deletedAt: null,
    deletedBy: null,
  };
  await products.add(product);
  return product;
}
