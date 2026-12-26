export const statusByCode = {
  VALIDATION_ERROR: 400,
  INVALID_QUERY: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof statusByCode;

const invalidRequest = {
  code: "VALIDATION_ERROR",
  message: "Request is invalid",
} as const;

/** The error a wrong part of a request gives. When several are wrong, the first listed here decides. */
export const errorByPart = {
  params: invalidRequest,
  body: invalidRequest,
  query: { code: "INVALID_QUERY", message: "Query is invalid" },
} as const satisfies Record<string, { code: ErrorCode; message: string }>;

export type RequestPart = keyof typeof errorByPart;

export const requestParts = Object.keys(errorByPart) as RequestPart[];

export interface ErrorDetail {
  field: string;
  message: string;
}

export class HttpError extends Error {
  // No parameter properties: Node cannot strip them.
  readonly code: ErrorCode;
  readonly details?: ErrorDetail[];

  constructor(code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

/** The error of a wrong request part, for a handler whose domain rule rejects a value. */
export function requestError(
  part: RequestPart,
  details: ErrorDetail[],
): HttpError {
  const { code, message } = errorByPart[part];
  return new HttpError(code, message, details);
}

const requestIds = new WeakMap<Request, string>();

/** The same request always gets the same ID, so a log line can carry it. */
export function requestIdOf(request: Request): string {
  let id = requestIds.get(request);
  if (id) return id;
  const header = request.headers.get("X-Request-Id");
  id =
    header && /^[A-Za-z0-9._-]{1,128}$/.test(header)
      ? header
      : crypto.randomUUID();
  requestIds.set(request, id);
  return id;
}

const unexpectedErrors = new WeakMap<Response, unknown>();

/**
 * What crashed a request, for the log. The response never holds it.
 * This Library prints nothing: a project without a logger must report the error itself.
 */
export function unexpectedErrorOf(response: Response): unknown {
  return unexpectedErrors.get(response);
}

export function internalError(error: unknown, requestId: string): Response {
  const response = failure(
    new HttpError("INTERNAL_ERROR", "Internal server error"),
    requestId,
  );
  unexpectedErrors.set(response, error);
  return response;
}

/** Where a page of records stands among all of them. */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export function success(
  data: unknown,
  requestId: string,
  status = 200,
  pagination?: Pagination,
): Response {
  const meta = {
    requestId,
    pagination: pagination && {
      ...pagination,
      totalPages: Math.ceil(pagination.total / pagination.limit),
    },
  };
  return Response.json({ data: data ?? null, meta }, { status });
}

export function failure(
  { code, message, details }: HttpError,
  requestId: string,
): Response {
  return Response.json(
    { error: { code, message, details }, meta: { requestId } },
    { status: statusByCode[code] },
  );
}

/** Answers a request that no route matches. */
export function notFound(request: Request): Response {
  return failure(new HttpError("NOT_FOUND", "Not found"), requestIdOf(request));
}
