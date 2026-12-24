export type Destination = (line: string) => void;

export type Fields = Record<string, unknown>;

export type Level = "debug" | "info" | "warn" | "error";

/** Writes one JSON object per line. `context` is added to every line. */
export function createLogger(write: Destination, context: Fields = {}) {
  const at = (level: Level) => (message: string, fields?: Fields) => {
    const own = { time: new Date().toISOString(), level, message };
    write(encode({ ...context, ...fields, ...own }, own));
  };
  return {
    debug: at("debug"),
    info: at("info"),
    warn: at("warn"),
    error: at("error"),
  };
}

// A field must never make the logger throw: the caller may already hold a finished response.
function encode(line: Fields, own: Fields): string {
  try {
    return JSON.stringify(line, readable());
  } catch (error) {
    // Something like a throwing `toJSON`: keep the fields that are not objects.
    const plain = Object.entries(line).filter(
      ([, value]) => typeof value !== "object",
    );
    return JSON.stringify(
      {
        ...Object.fromEntries(plain),
        ...own,
        encodingError: String(error),
      },
      readable(),
    );
  }
}

// A replacer for the values JSON cannot hold or would empty.
function readable() {
  // The objects being written, from the root down to the current one.
  const open: { source: object; written: unknown }[] = [];
  return function (this: unknown, _key: string, value: unknown) {
    if (typeof value === "bigint") return value.toString();
    if (typeof value !== "object" || value === null) return value;
    while (open.length && open.at(-1)!.written !== this) open.pop();
    if (open.some(({ source }) => source === value)) return "[Circular]";
    const written = plainError(value);
    open.push({ source: value, written });
    return written;
  };
}

// The name, message and stack of an Error are not enumerable, so JSON would give `{}`.
function plainError(value: object) {
  if (!(value instanceof Error)) return value;
  const { name, message, stack, cause } = value;
  return { name, message, stack, cause };
}
