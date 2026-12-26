import { HttpError, route, type Route } from "@ss/http";
import { z } from "zod";
import { add } from "../../application/products/add";
import type { ProductRepository } from "../../application/products/product-repository";
import { read } from "../../application/products/read";
import {
  ProductNotFoundError,
  productStatuses,
  SkuTakenError,
  type Product,
} from "../../domain/product";
import { getActor } from "../auth";

// PostgreSQL cannot store a NUL character in text.
const text = z.string().regex(/^[^\0]+$/);
const status = z.enum(productStatuses);
const time = z.iso.datetime();

const newProduct = z.object({
  // The unique index cannot hold a value of a few thousand bytes.
  sku: text.max(255),
  name: text,
  price: z.int().min(0),
  status: status.optional(),
});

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

const toResponse = (stored: Product) => ({
  ...stored,
  createdAt: stored.createdAt.toISOString(),
  updatedAt: stored.updatedAt.toISOString(),
  deletedAt: stored.deletedAt?.toISOString() ?? null,
});

/** Turns a rule the use case refused on into the error of the Standard Response. */
function refused(error: unknown): never {
  if (error instanceof SkuTakenError)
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
        add(products, getActor(request)!, body).then(toResponse, refused),
    }),
    route({
      method: "GET",
      path: "/products/:id",
      access: "products:read",
      params: z.object({ id: z.uuid() }),
      response: product,
      errors: ["NOT_FOUND"],
      handler: ({ params, request }) =>
        read(products, getActor(request)!, params.id).then(toResponse, refused),
    }),
  ];
}
