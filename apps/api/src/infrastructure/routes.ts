import { notFound, toRoutes, type Route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { version } from "../../package.json";
import type { ProductRepository } from "../application/products/product-repository";
import { secured, type Verify } from "./auth";
import { docsRoutes } from "./docs";
import { productRoutes } from "./http/products";
import { logged, loggedRoutes } from "./logging";

/** Every route of this application. */
export function appRoutes(products: ProductRepository): Route[] {
  return productRoutes(products);
}

export const contract = toOpenApi(
  // The contract reads the definitions only, so no handler reaches the repository.
  appRoutes({} as ProductRepository),
  { title: "bun-ss API", version },
);

/** Options for `Bun.serve`. Every route in `served` gets its access enforced. */
export function createApi(verify: Verify, served: Route[]) {
  return {
    routes: loggedRoutes({
      ...toRoutes(served.map(secured(verify))),
      ...docsRoutes(contract),
    }),
    fetch: logged(notFound),
  };
}
