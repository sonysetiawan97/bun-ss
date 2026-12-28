import {
  errorByPart,
  requestParts,
  statusByCode,
  type ErrorCode,
} from "./response.ts";
import type { Route } from "./route.ts";
import type { JsonSchema, StandardSchemaV1 } from "./standard-schema.ts";

export interface Content {
  "application/json": { schema: JsonSchema };
}

export interface Operation {
  security: Record<string, string[]>[];
  parameters: {
    name: string;
    in: "path" | "query";
    required: boolean;
    schema: JsonSchema;
  }[];
  requestBody?: { required: true; content: Content };
  responses: Record<string, { description: string; content: Content }>;
}

export interface OpenApiDocument {
  openapi: "3.1.0";
  info: { title: string; version: string };
  paths: Record<string, Record<string, Operation>>;
  components: { securitySchemes: Record<string, JsonSchema> };
}

const pathParameter = /:(\w+)/g;

/** Builds the API Contract from the same definitions that validate requests. */
export function toOpenApi(
  routes: Route[],
  info: OpenApiDocument["info"],
): OpenApiDocument {
  const paths: OpenApiDocument["paths"] = {};
  for (const route of routes) {
    const path = route.path.replace(pathParameter, "{$1}");
    (paths[path] ??= {})[route.method.toLowerCase()] = operationOf(route);
  }
  return {
    openapi: "3.1.0",
    info,
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  };
}

function operationOf(route: Route): Operation {
  return {
    security: securityOf(route.access),
    parameters: parametersOf(route),
    requestBody: route.body && {
      required: true,
      content: {
        "application/json": { schema: schemaOf(route, route.body, "input") },
      },
    },
    responses: responsesOf(route),
  };
}

function schemaOf(
  route: Route,
  schema: StandardSchemaV1,
  side: "input" | "output",
) {
  const { jsonSchema, vendor } = schema["~standard"];
  if (!jsonSchema)
    throw new Error(
      `${route.method} ${route.path}: ${vendor} cannot export JSON Schema`,
    );
  // shortcut: a `$ref` into `$defs` would not resolve from inside the document; move `$defs` to `components` when a schema is recursive or named.
  const { $schema, ...rest } = jsonSchema[side]({ target: "draft-2020-12" });
  return rest;
}

function securityOf(access: Route["access"]): Operation["security"] {
  if (access === "public") return [];
  return [{ bearerAuth: access === "authenticated" ? [] : [access] }];
}

function parametersOf(route: Route): Operation["parameters"] {
  return [...pathParametersOf(route), ...queryParametersOf(route)];
}

function partSchemaOf(
  route: Route,
  part: "params" | "query",
): { properties?: Record<string, JsonSchema>; required?: string[] } {
  const schema = route[part];
  if (!schema) return {};
  const object = schemaOf(route, schema, "input") as ReturnType<
    typeof partSchemaOf
  >;
  if (!object.properties)
    throw new Error(
      `${route.method} ${route.path}: ${part} schema has no top-level properties`,
    );
  return object;
}

function pathParametersOf(route: Route): Operation["parameters"] {
  const params = partSchemaOf(route, "params");
  const inPath = [...route.path.matchAll(pathParameter)].map(([, name]) => {
    const schema = params.properties
      ? params.properties[name!]
      : { type: "string" };
    if (!schema)
      throw new Error(
        `${route.method} ${route.path}: params schema does not declare the path parameter ${name}`,
      );
    return { name: name!, in: "path" as const, required: true, schema };
  });
  const extra = params.required?.find(
    (key) => !inPath.some(({ name }) => name === key),
  );
  if (extra)
    throw new Error(
      `${route.method} ${route.path}: params schema requires ${extra}, which is not a path parameter`,
    );
  return inPath;
}

function queryParametersOf(route: Route): Operation["parameters"] {
  const query = partSchemaOf(route, "query");
  return Object.entries(query.properties ?? {}).map(([name, schema]) => ({
    name,
    in: "query" as const,
    required: query.required?.includes(name) ?? false,
    schema,
  }));
}

function responsesOf(route: Route): Operation["responses"] {
  const responses: Operation["responses"] = {
    [route.status]: responseOf(
      "Success",
      { data: schemaOf(route, route.response, "output") },
      route.paginated,
    ),
  };
  const codesByStatus: Record<number, ErrorCode[]> = {};
  for (const code of errorsOf(route))
    (codesByStatus[statusByCode[code]] ??= []).push(code);
  for (const [status, codes] of Object.entries(codesByStatus))
    responses[status] = responseOf(codes.join(" or "), {
      error: objectSchema(
        {
          code: { type: "string", enum: codes },
          message: { type: "string" },
          details: {
            type: "array",
            items: objectSchema({
              field: { type: "string" },
              message: { type: "string" },
            }),
          },
        },
        ["code", "message"],
      ),
    });
  return responses;
}

function errorsOf(route: Route) {
  const { access, errors = [] } = route;
  const implied: (ErrorCode | false)[] = [
    ...requestParts.map((part) => !!route[part] && errorByPart[part].code),
    access !== "public" && "UNAUTHENTICATED",
    access !== "public" && access !== "authenticated" && "FORBIDDEN",
    "INTERNAL_ERROR",
  ];
  return new Set([...implied.filter((code) => code !== false), ...errors]);
}

function objectSchema(
  properties: Record<string, JsonSchema>,
  required = Object.keys(properties),
): JsonSchema {
  return { type: "object", properties, required };
}

function responseOf(
  description: string,
  body: Record<string, JsonSchema>,
  paginated = false,
): Operation["responses"][string] {
  const count = { type: "integer" };
  const meta = objectSchema({
    requestId: { type: "string" },
    ...(paginated && {
      pagination: objectSchema({
        page: count,
        limit: count,
        total: count,
        totalPages: count,
      }),
    }),
  });
  return {
    description,
    content: {
      "application/json": { schema: objectSchema({ ...body, meta }) },
    },
  };
}
