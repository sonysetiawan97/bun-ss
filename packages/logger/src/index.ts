export type Destination = (line: string) => void;

export type Fields = Record<string, unknown>;

export type Level = "debug" | "info" | "warn" | "error";

/** Writes one JSON object per line. `context` is added to every line. */
export function createLogger(write: Destination, context: Fields = {}) {
  const at = (level: Level) => (message: string, fields?: Fields) => {
    const own = { time: new Date().toISOString(), level, message };
    const line = [context, fields, own].flatMap(entries);
    const merged: Fields = Object.fromEntries(line);
    // `JSON.stringify` would call it on the line itself and replace every field.
    if (typeof merged.toJSON === "function") delete merged.toJSON;
    write(encode(merged));
  };
  return {
    debug: at("debug"),
    info: at("info"),
    warn: at("warn"),
    error: at("error"),
  };
}

const unencodable = "[Unencodable]";

// Spreading would run the getters before anything could catch them.
function entries(source: Fields = {}): [string, unknown][] {
  return Object.keys(source).map((key) => {
    try {
      return [key, source[key]];
    } catch {
      return [key, unencodable];
    }
  });
}

// A field must never make the logger throw: the caller may already hold a finished response.
function encode(line: Fields): string {
  try {
    return JSON.stringify(line, readable());
  } catch {
    // What the replacer cannot guard, such as a structure too deep to write.
    // shortcut: the joined line is unguarded, cap field sizes if a line can reach the string length limit.
    return `{${Object.entries(line).map(member).filter(Boolean).join(",")}}`;
  }
}

// One `"key":value` of a line, or an empty string for a value JSON leaves out.
function member([key, value]: [string, unknown]): string {
  try {
    return JSON.stringify({ [key]: value }, readable()).slice(1, -1);
  } catch {
    return `${JSON.stringify(key)}:${JSON.stringify(unencodable)}`;
  }
}

// A replacer for the values JSON cannot hold or would empty.
function readable() {
  // The objects being written, from the root down to the current one.
  const open: { source: object; written: unknown }[] = [];
  // The sources of `open`, to find a cycle without a search through the stack.
  const sources = new Set<object>();
  return function (this: unknown, _key: string, value: unknown) {
    if (typeof value === "bigint") return value.toString();
    if (typeof value !== "object" || value === null) return value;
    while (open.length && open.at(-1)!.written !== this)
      sources.delete(open.pop()!.source);
    if (sources.has(value)) return "[Circular]";
    try {
      // `guarded` would copy its keys, and it has none.
      if (value instanceof BigInt) return value.toString();
      const written = guarded(plainError(value));
      open.push({ source: value, written });
      sources.add(value);
      return written;
    } catch {
      return unencodable;
    }
  };
}

// A copy whose values are read one at a time, so a throwing getter or `toJSON` loses only itself.
function guarded(value: object): object {
  if (
    value instanceof Number ||
    value instanceof String ||
    value instanceof Boolean
  )
    return value;
  const source = value as Record<string, unknown>;
  const read = (key: string) => ({
    toJSON() {
      try {
        const child = source[key] as { toJSON?: unknown } | null | undefined;
        return typeof child?.toJSON === "function" ? child.toJSON(key) : child;
      } catch {
        return unencodable;
      }
    },
  });
  if (Array.isArray(value))
    return Array.from(value, (_, index) => read(String(index)));
  return Object.fromEntries(Object.keys(value).map((key) => [key, read(key)]));
}

// The name, message and stack of an Error are not enumerable, so JSON would give `{}`.
function plainError(value: object) {
  if (!(value instanceof Error)) return value;
  const { name, message, stack } = value;
  // `cause` stays unread here, so `guarded` can catch it on its own.
  return {
    name,
    message,
    stack,
    get cause() {
      return value.cause;
    },
  };
}
