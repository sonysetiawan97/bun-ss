# The API contract is generated from code

Each route is defined once with its schemas and required privilege, and `openapi.json` is generated from those definitions, so validation, types and documentation cannot disagree. We rejected writing the OpenAPI document first, because it needs a code generator and mainly helps when separate teams build against the contract in parallel.

## Consequences

- `openapi.json` is committed but never edited by hand; a test fails when it differs from the code.
- Schemas must come from a validator that can export JSON Schema through Standard Schema. Zod and ArkType can; Valibot needs an adapter.
