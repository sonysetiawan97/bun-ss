import { HttpError, route, type Route } from "@ss/http";
import {
  parseBoolean,
  parseQuery,
  queryParameters,
  type Fields,
} from "@ss/query";
import { z } from "zod";
import { add } from "../../application/products/add";
import { hardDelete } from "../../application/products/hard-delete";
import { list } from "../../application/products/list";
import type { ProductRepository } from "../../application/products/product-repository";
import { read } from "../../application/products/read";
import { restore } from "../../application/products/restore";
import { softDelete } from "../../application/products/soft-delete";
import { update } from "../../application/products/update";
import {
  minPrice,
  ProductNotDeletedError,
  ProductNotFoundError,
  productStatuses,
  productText,
  skuMaxLength,
  SkuTakenError,
  type Product,
} from "../../domain/product";
import { requireActor } from "../auth";
import { productFields } from "../database/products";

const text = z.string().regex(productText);
const status = z.enum(productStatuses);
const time = z.iso.datetime();

// Strict, so that a field the caller cannot set is refused and not silently dropped.
const newProduct = z.strictObject({
  sku: text.max(skuMaxLength),
  name: text,
  price: z.int().min(minPrice),
  status: status.optional(),
});

const productChanges = newProduct.partial();

const product = z.object({
  id: z.uuid(),
  sku: z.string(),
  name: z.string(),
  price: z.int(),
  status,
  createdAt: time,
  createdBy: z.uuid(),
  updatedAt: time,
  updatedBy: z.uuid(),
  deletedAt: time.nullable(),
  deletedBy: z.uuid().nullable(),
});

/** Lets `query` validate the query string, and describe it in the API Contract. */
function listQuery(fields: Fields) {
  const parameters = Object.entries(queryParameters(fields)).map(
    ([name, schema]) => [name, z.unknown().optional().meta(schema)],
  );
  parameters.push([
    "deleted",
    z.unknown().optional().meta({ type: "boolean", default: false }),
  ]);
  // Loose, so that a Filter that is not described reaches `parseQuery`, which rejects it.
  // Any other unknown parameter is ignored.
  return z
    .looseObject(Object.fromEntries(parameters))
    .transform((params, context) => {
      const parsed = parseQuery(fields, params);
      const deleted =
        params.deleted !== undefined && parseBoolean(params.deleted);
      if ("data" in parsed && typeof deleted === "boolean")
        return { ...parsed.data, deleted };
      const errors = "errors" in parsed ? parsed.errors : [];
      if (typeof deleted === "string")
        errors.push({ field: "deleted", message: deleted });
      for (const { field, message } of errors)
        context.addIssue({ code: "custom", path: [field], message });
      return z.NEVER;
    });
}

const toResponse = (stored: Product) => ({
  ...stored,
  createdAt: stored.createdAt.toISOString(),
  updatedAt: stored.updatedAt.toISOString(),
  deletedAt: stored.deletedAt?.toISOString() ?? null,
});

/** Turns a rule the use case refused on into the error of the Standard Response. */
function refused(error: unknown): never {
  if (error instanceof SkuTakenError || error instanceof ProductNotDeletedError)
    throw new HttpError("CONFLICT", error.message);
  if (error instanceof ProductNotFoundError)
    throw new HttpError("NOT_FOUND", error.message);
  throw error;
}

export function productRoutes(products: ProductRepository): Route[] {
  return [
    route({
      method: "POST",
      path: "/products",
      access: "products:add",
      body: newProduct,
      response: product,
      status: 201,
      errors: ["CONFLICT"],
      handler: ({ body, request }) =>
        add(products, requireActor(request), body).then(toResponse, refused),
    }),
    route({
      method: "GET",
      path: "/products",
      access: "products:list",
      query: listQuery(productFields),
      response: z.array(product),
      paginated: true,
      handler: async ({ query, request }) => {
        const { products: found, total } = await list(
          products,
          requireActor(request),
          query,
        );
        const { page, limit } = query;
        return {
          data: found.map(toResponse),
          pagination: { page, limit, total },
        };
      },
    }),
    route({
      method: "GET",
      path: "/products/:id",
      access: "products:read",
      params: z.object({ id: z.uuid() }),
      response: product,
      errors: ["NOT_FOUND"],
      handler: ({ params, request }) =>
        read(products, requireActor(request), params.id).then(
          toResponse,
          refused,
        ),
    }),
    route({
      method: "PATCH",
      path: "/products/:id",
      access: "products:update",
      params: z.object({ id: z.uuid() }),
      body: productChanges,
      response: product,
      errors: ["NOT_FOUND", "CONFLICT"],
      handler: ({ params, body, request }) =>
        update(products, requireActor(request), params.id, body).then(
          toResponse,
          refused,
        ),
    }),
    route({
      method: "DELETE",
      path: "/products/:id",
      access: "products:soft-delete",
      params: z.object({ id: z.uuid() }),
      response: product,
      errors: ["NOT_FOUND"],
      handler: ({ params, request }) =>
        softDelete(products, requireActor(request), params.id).then(
          toResponse,
          refused,
        ),
    }),
    route({
      method: "POST",
      path: "/products/:id/restore",
      access: "products:restore",
      params: z.object({ id: z.uuid() }),
      response: product,
      errors: ["NOT_FOUND", "CONFLICT"],
      handler: ({ params, request }) =>
        restore(products, requireActor(request), params.id).then(
          toResponse,
          refused,
        ),
    }),
    route({
      method: "DELETE",
      path: "/products/:id/permanent",
      access: "products:hard-delete",
      params: z.object({ id: z.uuid() }),
      response: z.object({ id: z.uuid() }),
      errors: ["NOT_FOUND", "CONFLICT"],
      handler: ({ params, request }) =>
        hardDelete(products, requireActor(request), params.id).catch(refused),
    }),
  ];
}
