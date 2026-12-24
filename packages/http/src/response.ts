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

export function requestIdOf(request: Request): string {
  const header = request.headers.get("X-Request-Id");
  return header && /^[A-Za-z0-9._-]{1,128}$/.test(header)
    ? header
    : crypto.randomUUID();
}

export function success(
  data: unknown,
  requestId: string,
  status = 200,
): Response {
  return Response.json({ data: data ?? null, meta: { requestId } }, { status });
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
