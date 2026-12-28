import { notFound, toRoutes, type Route } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { version } from "../../package.json";
import type { Dependencies } from "../application/dependencies";
import { secured, type Verify } from "./auth";
import { docsRoutes } from "./docs";
import { userRoutes } from "./http/users";
import { logged, loggedRoutes } from "./logging";

/** Every route of this application. */
export function appRoutes(dependencies: Dependencies): Route[] {
  return userRoutes(dependencies);
}

export const contract = toOpenApi(
  // The contract reads the definitions only, so no handler reaches these.
  appRoutes({} as Dependencies),
  { title: "bun-ss Auth Service API", version },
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
