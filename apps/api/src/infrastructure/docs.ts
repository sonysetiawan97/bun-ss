import type { OpenApiDocument } from "@ss/http/openapi";
import page from "./docs.html";

/** `/openapi.json` and `/docs`. Neither route exists in production. */
export function docsRoutes(
  contract: OpenApiDocument,
): Record<string, Bun.HTMLBundle | { GET: () => Response }> {
  // Decided as the routes are built: an HTML import cannot be wrapped per request.
  if (process.env.NODE_ENV === "production") return {};
  return {
    "/openapi.json": { GET: () => Response.json(contract) },
    "/docs": page,
  };
}
