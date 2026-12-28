// The types of Standard Schema 1.1.0, copied as its spec recommends, so that the Library needs no dependency.
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
    ) => Result<Output> | Promise<Result<Output>>;
    readonly types?:
      { readonly input: Input; readonly output: Output } | undefined;
    // Standard JSON Schema, which only the contract generator needs.
    readonly jsonSchema?: JsonSchemaConverter | undefined;
  };
}

export type JsonSchema = Record<string, unknown>;

export interface JsonSchemaConverter {
  readonly input: (options: { readonly target: "draft-2020-12" }) => JsonSchema;
  readonly output: (options: {
    readonly target: "draft-2020-12";
  }) => JsonSchema;
}

export type Result<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<Issue> };

export interface Issue {
  readonly message: string;
  readonly path?:
    ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
}

export type InferOutput<Schema extends StandardSchemaV1> = NonNullable<
  Schema["~standard"]["types"]
>["output"];
