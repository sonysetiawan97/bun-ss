import { expect, test } from "bun:test";
import { route, type StandardSchemaV1 } from "@ss/http";
import { toOpenApi } from "@ss/http/openapi";
import { z } from "zod";

const info = { title: "Items", version: "1.0.0" };
const response = z.object({ id: z.string() });
const handler = () => ({ id: "1" });

const document = toOpenApi(
  [
    route({
      method: "PATCH",
      path: "/items/:id",
      access: "items:update",
      params: z.object({ id: z.uuid() }),
      query: z.object({ dry: z.string().optional(), by: z.string() }),
      body: z.object({ name: z.string() }),
      errors: ["NOT_FOUND", "CONFLICT"],
      response,
      handler,
    }),
    route({
      method: "GET",
      path: "/items/:id",
      access: "authenticated",
      response,
      handler,
    }),
    route({
      method: "POST",
      path: "/items",
      access: "public",
      status: 201,
      response,
      handler,
    }),
  ],
  info,
);

const patch = document.paths["/items/{id}"]!.patch!;
const get = document.paths["/items/{id}"]!.get!;
const add = document.paths["/items"]!.post!;
type ErrorSchema = {
  properties: { error: { properties: { code: { enum: string[] } } } };
};
const meta = {
  type: "object",
  properties: { requestId: { type: "string" } },
  required: ["requestId"],
};
const schemaOf = (response: (typeof patch.responses)[string] | undefined) =>
  response!.content["application/json"].schema;

test("the document is OpenAPI 3.1 with the given info", () => {
  expect(document.openapi).toBe("3.1.0");
  expect(document.info).toEqual(info);
});

test("states the path, query and body of a request", () => {
  expect(patch.parameters).toEqual([
    {
      name: "id",
      in: "path",
      required: true,
      schema: expect.objectContaining({ type: "string", format: "uuid" }),
    },
    {
      name: "dry",
      in: "query",
      required: false,
      schema: { type: "string" },
    },
    { name: "by", in: "query", required: true, schema: { type: "string" } },
  ]);
  expect(patch.requestBody).toEqual({
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: { name: { type: "string" } },
          required: ["name"],
        },
      },
    },
  });
  expect(add.requestBody).toBeUndefined();
});

test("a path parameter without a schema is a string", () => {
  expect(get.parameters).toEqual([
    { name: "id", in: "path", required: true, schema: { type: "string" } },
  ]);
});

test("states the success response inside the Standard Response", () => {
  expect(schemaOf(add.responses["201"])).toEqual({
    type: "object",
    properties: {
      data: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
        additionalProperties: false,
      },
      meta,
    },
    required: ["data", "meta"],
  });
});

test("states the errors each route can answer, grouped by status", () => {
  const codes = (operation: typeof patch) =>
    Object.fromEntries(
      Object.entries(operation.responses)
        .filter(([status]) => Number(status) >= 400)
        .map(([status, value]) => [
          status,
          (schemaOf(value) as ErrorSchema).properties.error.properties.code
            .enum,
        ]),
    );
  expect(codes(patch)).toEqual({
    400: ["VALIDATION_ERROR", "INVALID_QUERY"],
    401: ["UNAUTHENTICATED"],
    403: ["FORBIDDEN"],
    404: ["NOT_FOUND"],
    409: ["CONFLICT"],
    500: ["INTERNAL_ERROR"],
  });
  expect(codes(get)).toEqual({
    401: ["UNAUTHENTICATED"],
    500: ["INTERNAL_ERROR"],
  });
  expect(codes(add)).toEqual({ 500: ["INTERNAL_ERROR"] });
});

test("states the access of each route", () => {
  expect(patch.security).toEqual([{ bearerAuth: ["items:update"] }]);
  expect(get.security).toEqual([{ bearerAuth: [] }]);
  expect(add.security).toEqual([]);
  expect(document.components.securitySchemes.bearerAuth).toEqual({
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
  });
});

test("rejects a validator that cannot export JSON Schema", () => {
  const bare: StandardSchemaV1<string> = {
    "~standard": {
      version: 1,
      vendor: "bare",
      validate: () => ({ value: "" }),
    },
  };
  const broken = route({
    method: "GET",
    path: "/bare",
    access: "public",
    response: bare,
    handler: () => "",
  });
  expect(() => toOpenApi([broken], info)).toThrow(
    "GET /bare: bare cannot export JSON Schema",
  );
});

test.each([
  [
    "a union",
    z.union([z.object({ a: z.string() }), z.object({ b: z.string() })]),
  ],
  ["a record", z.record(z.string(), z.string())],
])("rejects a query schema that is %s", (_, query) => {
  const broken = route({
    method: "GET",
    path: "/search",
    access: "public",
    query,
    response,
    handler,
  });
  expect(() => toOpenApi([broken], info)).toThrow(
    "GET /search: query schema has no top-level properties",
  );
});

test.each([
  [
    "a union",
    z.union([z.object({ id: z.string() }), z.object({ slug: z.string() })]),
  ],
  ["a record", z.record(z.string(), z.string())],
])("rejects a params schema that is %s", (_, params) => {
  const broken = route({
    method: "GET",
    path: "/search/:id",
    access: "public",
    params,
    response,
    handler,
  });
  expect(() => toOpenApi([broken], info)).toThrow(
    "GET /search/:id: params schema has no top-level properties",
  );
});

test("describes a path parameter as a string without a params schema", () => {
  expect(get.parameters).toEqual([
    { name: "id", in: "path", required: true, schema: { type: "string" } },
  ]);
});

test("rejects a params schema that lacks a path parameter", () => {
  const broken = route({
    method: "GET",
    path: "/a/:id/b/:itemId",
    access: "public",
    params: z.object({ id: z.string() }),
    response,
    handler,
  });
  expect(() => toOpenApi([broken], info)).toThrow(
    "GET /a/:id/b/:itemId: params schema does not declare the path parameter itemId",
  );
});

test("rejects a params schema that requires a key the path does not have", () => {
  const broken = route({
    method: "GET",
    path: "/a/:id",
    access: "public",
    params: z.object({ id: z.string(), slug: z.string() }),
    response,
    handler,
  });
  expect(() => toOpenApi([broken], info)).toThrow(
    "GET /a/:id: params schema requires slug, which is not a path parameter",
  );
});

test("accepts an optional params key the path does not have", () => {
  const open = route({
    method: "GET",
    path: "/a/:id",
    access: "public",
    params: z.object({ id: z.string(), slug: z.string().optional() }),
    response,
    handler,
  });
  const operation = toOpenApi([open], info).paths["/a/{id}"]!.get!;
  expect(operation.parameters.map(({ name }) => name)).toEqual(["id"]);
});
