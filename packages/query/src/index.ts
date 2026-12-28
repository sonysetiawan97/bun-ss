export type FieldType =
  "string" | "number" | "date" | "enum" | "id" | "boolean";

export interface Field {
  type: FieldType;
  /** The database column, which the request never names. */
  column: string;
  sort?: boolean;
  filter?: boolean;
  /** What an `enum` field allows. Without it, any text is taken. */
  allowed?: readonly string[];
}

/** The fields an endpoint declares, by their name in the query string. */
export type Fields = Record<string, Field>;

export interface SortField {
  field: string;
  direction: "asc" | "desc";
}

const comparisons = ["eq", "neq", "in", "nin", "isNull"] as const;
const ordering = [...comparisons, "gt", "gte", "lt", "lte"] as const;

const operatorsByType = {
  string: [...comparisons, "contains", "startsWith", "endsWith"],
  number: ordering,
  date: ordering,
  enum: comparisons,
  id: comparisons,
  boolean: ["eq", "neq", "isNull"],
} as const satisfies Record<FieldType, readonly string[]>;

export type Operator = (typeof operatorsByType)[FieldType][number];

export interface Filter {
  field: string;
  operator: Operator;
  /** One value, except for `in` and `nin`. A boolean is `true` or `false`; a date alone is its midnight in UTC. */
  values: string[];
}

export interface ListQuery {
  filters: Filter[];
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

const booleans: Record<string, string> = {
  true: "true",
  1: "true",
  false: "false",
  0: "false",
};

// ISO 8601: a date, or a date and time with its zone.
const isoDate =
  /^(\d{4}-\d\d-\d\d)(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-](0\d|1[0-4]):[0-5]\d))?$/;

function dateOf(value: string) {
  const [, day, time] = isoDate.exec(value) ?? [];
  if (!day || day.startsWith("0000")) return;
  // `Date` moves a day that does not exist, such as 30 February, into the next month.
  const real = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(real.getTime()) || !real.toISOString().startsWith(day))
    return;
  return time ? value : `${day}T00:00:00Z`;
}

const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

/** For each type: the value in the form a `Filter` holds, or nothing when it is of another type. */
const valueOf: Record<
  FieldType,
  (value: string, field: Field) => string | undefined
> = {
  // PostgreSQL cannot store a NUL character in text.
  string: (value) => (value.includes("\0") ? undefined : value),
  number: (value) => (/^-?\d+(\.\d+)?$/.test(value) ? value : undefined),
  date: dateOf,
  enum: (value, { allowed }) =>
    !value.includes("\0") && (allowed?.includes(value) ?? true)
      ? value
      : undefined,
  id: (value) => (uuid.test(value) ? value : undefined),
  boolean: (value) =>
    Object.hasOwn(booleans, value) ? booleans[value] : undefined,
};

const givenTwice = "Must be given once";

const wrongValue: Record<FieldType, string> = {
  string: "Must be text",
  number: "Must be a number",
  date: "Must be an ISO 8601 date, or date and time with a time zone",
  enum: "Is not one of the allowed values",
  id: "Must be a UUID",
  boolean: "Must be true, 1, false or 0",
};

/** A boolean parameter of the endpoint itself, spelled as in a Filter, or what is wrong with it. */
export function parseBoolean(value: unknown): boolean | string {
  if (typeof value !== "string") return givenTwice;
  const parsed = Object.hasOwn(booleans, value) ? booleans[value] : undefined;
  return parsed ? parsed === "true" : wrongValue.boolean;
}

/** One `filter[<field>][<operator>]` parameter as a `Filter`, or what is wrong with it. */
function parseFilter(
  fields: Fields,
  key: string,
  value: unknown,
): Filter | string {
  const [, name, operator] =
    /^filter\[([^[\]]*)\]\[([^[\]]*)\]$/.exec(key) ?? [];
  if (name === undefined || operator === undefined)
    return "Must be written filter[<field>][<operator>]";
  const field = Object.hasOwn(fields, name) ? fields[name] : undefined;
  if (!field?.filter) return `Cannot filter by "${name}"`;
  const operators: readonly string[] = operatorsByType[field.type];
  if (!operators.includes(operator))
    return `Allowed operators: ${operators.join(", ")}`;
  if (typeof value !== "string") return givenTwice;

  const type = operator === "isNull" ? "boolean" : field.type;
  const parts =
    operator === "in" || operator === "nin" ? value.split(",") : [value];
  const values: string[] = [];
  for (const part of parts) {
    const parsed = valueOf[type](part, field);
    if (parsed === undefined) return wrongValue[type];
    values.push(parsed);
  }
  return { field: name, operator: operator as Operator, values };
}

type Fail = (field: string, message: string) => void;

function parseFilters(
  fields: Fields,
  params: Record<string, unknown>,
  fail: Fail,
): Filter[] {
  const filters: Filter[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (key !== "filter" && !key.startsWith("filter[")) continue;
    const filter = parseFilter(fields, key, value);
    if (typeof filter === "string") fail(key, filter);
    else filters.push(filter);
  }
  return filters;
}

function parseSort(fields: Fields, value: unknown, fail: Fail): SortField[] {
  if (value === undefined)
    return Object.hasOwn(fields, "createdAt")
      ? [{ field: "createdAt", direction: "desc" }]
      : [];
  if (typeof value !== "string") {
    fail("sort", givenTwice);
    return [];
  }
  const sort = value.split(",").map((part): SortField => {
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
  return sort;
}

/** Without `sort`, the order is `-createdAt` when that field is declared. */
export function parseQuery(
  fields: Fields,
  params: Record<string, unknown>,
): { data: ListQuery } | { errors: QueryError[] } {
  const errors: QueryError[] = [];
  const fail: Fail = (field, message) => {
    errors.push({ field, message });
  };
  function wholeNumber(name: string, fallback: number, max: number) {
    const value = params[name];
    if (value === undefined) return fallback;
    const number =
      typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0;
    if (number >= 1 && number <= max) return number;
    fail(name, `Must be a whole number from 1 to ${max}`);
    return fallback;
  }

  const data = {
    filters: parseFilters(fields, params, fail),
    sort: parseSort(fields, params.sort, fail),
    // The highest page whose offset is still an exact number.
    page: wholeNumber(
      "page",
      1,
      Math.floor(Number.MAX_SAFE_INTEGER / maxLimit),
    ),
    limit: wholeNumber("limit", defaultLimit, maxLimit),
  };
  return errors.length ? { errors } : { data };
}

const schemaByType: Record<FieldType, Record<string, unknown>> = {
  string: { type: "string" },
  number: { type: "number" },
  date: { type: "string", format: "date-time" },
  enum: { type: "string" },
  id: { type: "string", format: "uuid" },
  boolean: { type: "boolean" },
};

function filterSchema(
  { type, allowed }: Field,
  operator: Operator,
): Record<string, unknown> {
  if (operator === "isNull") return schemaByType.boolean;
  if (operator === "in" || operator === "nin") {
    const choices = allowed ? ` Allowed: ${allowed.join(", ")}.` : "";
    return {
      type: "string",
      description: `Values separated by commas.${choices}`,
    };
  }
  return { ...schemaByType[type], ...(allowed && { enum: [...allowed] }) };
}

/** The query parameters as JSON Schema, for the application to put in its API Contract. */
export function queryParameters(
  fields: Fields,
): Record<string, Record<string, unknown>> {
  const filters = Object.entries(fields)
    .filter(([, field]) => field.filter)
    .flatMap(([name, field]) =>
      operatorsByType[field.type].map((operator) => [
        `filter[${name}][${operator}]`,
        filterSchema(field, operator),
      ]),
    );
  const sortable = Object.keys(fields).filter((name) => fields[name]!.sort);
  return {
    ...Object.fromEntries(filters),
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
