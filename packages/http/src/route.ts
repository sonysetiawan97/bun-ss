import {
  failure,
  HttpError,
  internalError,
  requestError,
  requestIdOf,
  requestParts,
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
    /** The request itself, for what the application tied to it, such as the Actor. Its body is already read. */
    request: Request;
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
      const params = await validate(definition.params, rawParams, "params");
      const query = await validate(definition.query, queryOf(request), "query");
      const body = await readBody(definition.body, request);
      const parts = { params, query, body };
      const wrong = requestParts.find((part) => parts[part].invalid.length);
      if (wrong) {
        throw requestError(
          wrong,
          requestParts.flatMap((part) => parts[part].invalid),
        );
      }

      const data = await handler({
        params: params.value,
        query: query.value,
        body: body.value,
        requestId,
        request,
      } as Parameters<typeof handler>[0]);
      return success(data, requestId, status);
    } catch (error) {
      if (error instanceof HttpError) return failure(error, requestId);
      return internalError(error, requestId);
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

/** One part of a request after validation: its value, or else its wrong fields. */
interface Validated {
  value?: unknown;
  invalid: ErrorDetail[];
}

async function readBody(
  schema: StandardSchemaV1 | undefined,
  request: Request,
): Promise<Validated> {
  if (!schema) return { invalid: [] };
  // JSON has no `undefined`, so it can only mean the body did not parse.
  const json: unknown = await request.json().catch(() => undefined);
  if (json === undefined)
    return { invalid: [{ field: "body", message: "Must be valid JSON" }] };
  return validate(schema, json, "body");
}

async function validate(
  schema: StandardSchemaV1 | undefined,
  value: unknown,
  source: string,
): Promise<Validated> {
  if (!schema) return { invalid: [] };
  const result = await schema["~standard"].validate(value);
  if (!result.issues) return { value: result.value, invalid: [] };
  return {
    invalid: result.issues.map((issue) => ({
      field: fieldOf(issue) || source,
      message: issue.message,
    })),
  };
}

function fieldOf({ path = [] }: Issue): string {
  return path
    .map((segment) =>
      String(typeof segment === "object" ? segment.key : segment),
    )
    .join(".");
}
