export type FieldType =
  "string" | "number" | "date" | "enum" | "id" | "boolean";

export interface Field {
  type: FieldType;
  /** The database column, which the request never names. */
  column: string;
  sort?: boolean;
}

/** The fields an endpoint declares, by their name in the query string. */
export type Fields = Record<string, Field>;

export interface SortField {
  field: string;
  direction: "asc" | "desc";
}

export interface ListQuery {
  sort: SortField[];
  page: number;
  limit: number;
}

export interface QueryError {
  field: string;
  message: string;
}

const defaultLimit = 20;
const maxLimit = 100;

/** Without `sort`, the order is `-createdAt` when that field is declared. */
export function parseQuery(
  fields: Fields,
  params: Record<string, unknown>,
): { data: ListQuery } | { errors: QueryError[] } {
  const errors: QueryError[] = [];
  const fail = (field: string, message: string) => {
    errors.push({ field, message });
  };

  let sort: SortField[] = Object.hasOwn(fields, "createdAt")
    ? [{ field: "createdAt", direction: "desc" }]
    : [];
  if (params.sort !== undefined) {
    if (typeof params.sort !== "string") fail("sort", "Must be given once");
    else {
      sort = params.sort.split(",").map((part) => {
        const descending = part.startsWith("-");
        return {
          field: descending ? part.slice(1) : part,
          direction: descending ? "desc" : "asc",
        };
      });
      const wrong = sort.find(
        ({ field }) => !Object.hasOwn(fields, field) || !fields[field]!.sort,
      );
      if (wrong) fail("sort", `Cannot sort by "${wrong.field}"`);
    }
  }

  function wholeNumber(name: string, fallback: number, max: number) {
    const value = params[name];
    if (value === undefined) return fallback;
    const number =
      typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0;
    if (number >= 1 && number <= max) return number;
    fail(name, `Must be a whole number from 1 to ${max}`);
    return fallback;
  }
  // The highest page whose offset is still an exact number.
  const page = wholeNumber(
    "page",
    1,
    Math.floor(Number.MAX_SAFE_INTEGER / maxLimit),
  );
  const limit = wholeNumber("limit", defaultLimit, maxLimit);

  return errors.length ? { errors } : { data: { sort, page, limit } };
}

/** The query parameters as JSON Schema, for the application to put in its API Contract. */
export function queryParameters(
  fields: Fields,
): Record<"sort" | "page" | "limit", Record<string, unknown>> {
  const sortable = Object.keys(fields).filter((name) => fields[name]!.sort);
  return {
    sort: {
      type: "string",
      description: `Fields separated by commas, "-" for descending. Allowed: ${sortable.join(", ")}.`,
    },
    page: { type: "integer", minimum: 1, default: 1 },
    limit: {
      type: "integer",
      minimum: 1,
      maximum: maxLimit,
      default: defaultLimit,
    },
  };
}
