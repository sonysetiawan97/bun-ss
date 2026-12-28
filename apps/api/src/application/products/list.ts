import { checkPrivilege, type Actor } from "@ss/auth";
import { privilegesByRole } from "../../domain/privileges";
import type { ProductListQuery, ProductRepository } from "./product-repository";

export async function list(
  products: ProductRepository,
  actor: Actor,
  query: ProductListQuery,
) {
  checkPrivilege(privilegesByRole, actor.role, "products:list");
  // Who may Restore a product may see the soft-deleted ones.
  if (query.deleted)
    checkPrivilege(privilegesByRole, actor.role, "products:restore");
  return products.list(query);
}
