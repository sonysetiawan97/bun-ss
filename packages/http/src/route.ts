import {
  failure,
  HttpError,
  requestIdOf,
  success,
  type ErrorCode,
  type ErrorDetail,
} from "./response.ts";
import type {
  InferOutput,
  Issue,
  StandardSchemaV1,
} from "./standard-schema.ts";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Who may call a route. Anything with a colon is a Privilege, such as `products:add`. */
export type Access = "public" | "authenticated" | `${string}:${string}`;

type Input<Schema> = Schema extends StandardSchemaV1
  ? InferOutput<Schema>
  : undefined;

export interface RouteDefinition<
  Params,
  Query,
  Body,
  Data extends StandardSchemaV1,
> {
  method: Method;
  path: string;
  access: Access;
  params?: Params;
  query?: Query;
  body?: Body;
  response: Data;
  status?: 200 | 201;
  /** Errors the handler throws. Those of validation, access and crashes are implied. */
  errors?: ErrorCode[];
  handler: (input: {
    params: Input<Params>;
    query: Input<Query>;
    body: Input<Body>;
    requestId: string;
  }) => InferOutput<Data> | Promise<InferOutput<Data>>;
}

export interface Route {
  method: Method;
  path: string;
  access: Access;
  params?: StandardSchemaV1;
  query?: StandardSchemaV1;
  body?: StandardSchemaV1;
  response: StandardSchemaV1;
  status: 200 | 201;
  errors?: ErrorCode[];
  handle: (
    request: Request,
    params?: Record<string, string>,
  ) => Promise<Response>;
}

export function route<
  Data extends StandardSchemaV1,
  Params extends StandardSchemaV1 | undefined = undefined,
  Query extends StandardSchemaV1 | undefined = undefined,
  Body extends StandardSchemaV1 | undefined = undefined,
>({
  handler,
  status = 200,
  ...definition
}: RouteDefinition<Params, Query, Body, Data>): Route {
  async function handle(
    request: Request,
    rawParams: Record<string, string> = {},
  ): Promise<Response> {
    const requestId = requestIdOf(request);
    try {
      const invalid: ErrorDetail[] = [];
      const invalidQuery: ErrorDetail[] = [];
      const params = await validate(
        definition.params,
        rawParams,
        "params",
        invalid,
      );
      const query = await validate(
        definition.query,
        queryOf(request),
        "query",
        invalidQuery,
      );
      const body =
        definition.body &&
        (await validate(
          definition.body,
          await jsonOf(request),
          "body",
          invalid,
        ));
      if (invalid.length)
        throw new HttpError("VALIDATION_ERROR", "Request is invalid", [
          ...invalid,
          ...invalidQuery,
        ]);
      if (invalidQuery.length)
        throw new HttpError("INVALID_QUERY", "Query is invalid", invalidQuery);

      const data = await handler({
        params,
        query,
        body,
        requestId,
      } as Parameters<typeof handler>[0]);
      return success(data, requestId, status);
    } catch (error) {
      if (error instanceof HttpError) return failure(error, requestId);
      console.error(requestId, error);
      return failure(
        new HttpError("INTERNAL_ERROR", "Internal server error"),
        requestId,
      );
    }
  }

  return { ...definition, status, handle };
}

/** Groups routes by path and method, the shape `Bun.serve` takes as `routes`. */
export function toRoutes(routes: Route[]) {
  const byPath: Record<
    string,
    Partial<
      Record<
        Method,
        (request: Request & { params?: object }) => Promise<Response>
      >
    >
  > = {};
  for (const { method, path, handle } of routes) {
    (byPath[path] ??= {})[method] = (request) =>
      handle(request, request.params as Record<string, string>);
  }
  return byPath;
}

// A repeated key becomes an array, so a schema that expects one value rejects it instead of picking one.
function queryOf(request: Request) {
  const search = new URL(request.url).searchParams;
  return Object.fromEntries(
    [...new Set(search.keys())].map((key) => {
      const values = search.getAll(key);
      return [key, values.length > 1 ? values : values[0]];
    }),
  );
}

async function jsonOf(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError("VALIDATION_ERROR", "Request is invalid", [
      { field: "body", message: "Must be valid JSON" },
    ]);
  }
}

async function validate(
  schema: StandardSchemaV1 | undefined,
  value: unknown,
  source: string,
  details: ErrorDetail[],
): Promise<unknown> {
  if (!schema) return undefined;
  const result = await schema["~standard"].validate(value);
  if (!result.issues) return result.value;
  details.push(
    ...result.issues.map((issue) => ({
      field: fieldOf(issue) || source,
      message: issue.message,
    })),
  );
}

function fieldOf({ path = [] }: Issue): string {
  return path
    .map((segment) =>
      String(typeof segment === "object" ? segment.key : segment),
    )
    .join(".");
}
