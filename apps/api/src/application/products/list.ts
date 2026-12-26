import { checkPrivilege, type Actor } from "@ss/auth";
import type { ListQuery } from "@ss/query";
import { privilegesByRole } from "../../domain/privileges";
import type { ProductRepository } from "./product-repository";

export async function list(
  products: ProductRepository,
  actor: Actor,
  query: ListQuery,
) {
  checkPrivilege(privilegesByRole, actor.role, "products:list");
  return products.list(query);
}
