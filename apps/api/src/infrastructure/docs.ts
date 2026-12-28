import type { OpenApiDocument } from "@ss/http/openapi";

const page = Bun.file(new URL("./docs.html", import.meta.url));
/** `/openapi.json` and `/docs`. Neither route exists in production. */
export function docsRoutes(
  contract: OpenApiDocument,
): Record<string, { GET: () => Response }> {
  if (process.env.NODE_ENV === "production") return {};
  return {
    "/openapi.json": { GET: () => Response.json(contract) },
    // Not an HTML import: that cannot be wrapped, so its requests would not be logged.
    "/docs": { GET: () => new Response(page) },
  };
}
