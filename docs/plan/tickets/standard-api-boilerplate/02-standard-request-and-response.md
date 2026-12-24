# 02 — Standard Request and Standard Response

- **Date:** 2026-12-24
- **Status:** done
- **Selesai:** 2026-12-24 · bun-ss@uncommitted
- **Blocked by:** 01 Turn the repository into a monorepo
- **Source:** `docs/spec/standard-api-boilerplate.md`

## What to build

The `http` Library exists, and `greetings` uses it. A route is defined once with its method, path, request schemas, response schema and access, and that definition validates the request and gives the handler typed data. Every answer has the Standard Response shape, errors use the fixed list of codes, and every request has a request ID. Validation accepts any Standard Schema validator; the Boilerplate uses Zod. Access is recorded in the definition here but not yet enforced.

**Test seam:** seam B, the public imports of `http`, and seam A, the HTTP API called with `fetch`.

## Acceptance criteria

- [ ] Success and error answers match the Standard Response in the API list, including `404` for an unknown path
- [ ] A wrong body, path parameter or query string answers `400` with the right code and names each wrong field
- [ ] An unexpected error answers `500 INTERNAL_ERROR` without any detail of the error
- [ ] A valid `X-Request-Id` comes back in `meta.requestId`; a missing or malformed one is replaced by a new ID
- [ ] A route definition without a stated access fails the type check
- [ ] The Library uses no `Bun.*` API and has no runtime dependency
- [ ] `http` reaches 70% coverage of lines and functions, and falling below that fails the tests

## Status notes

- **Review:** `ss-code-review-001`, 0 Violations, 4 Suggestions.
- **Suggestion** [ddd:invariants] `apps/api/src/infrastructure/routes.ts:9`: the rule "a name must not be blank", its trimming and its message are written in the route schema and again in `apps/api/src/domain/greeting.ts:3,8-9`. The route no longer handles `EmptyNameError`, so if the two rules drift apart, the caller gets `500` instead of `400`. Direction: when `products` replaces `greetings`, keep each business rule in the domain only and translate its error to an `HttpError` in one place in the HTTP layer.
- **Suggestion** [clean:error-handling] `packages/http/src/route.ts:155`: `jsonOf` throws as soon as the body is not JSON, which discards the path parameter and query errors already collected. A request with a wrong `id`, a wrong query and the body `{` names only `body`, while the same request with the body `{}` names every wrong field. The code and message of the error are also written twice (lines 99 and 159). Direction: add the JSON error to the collected details and throw from one place.
- **Suggestion** [clean:arguments] `packages/http/src/route.ts:165`: `validate` has four parameters, and `details` is an output parameter, so it both returns a value and changes its caller's array. Direction: return either the value or the list of details, and let `handle` combine them.
- **Suggestion** [clean:tests] `packages/http/src/index.test.ts:88`: one test checks two concepts, choosing a route by method and keeping a `null` result in `data`. Direction: split it in two.
- **Checks:** typecheck pass (11 files); tests pass (28 of 28); coverage 100% of lines and functions, threshold 70%; acceptance 7 of 7 criteria met.
- uncovered: none
- unverified: 0 criteria. Not checked: the Node, Deno and edge runtimes, which no criterion asks for.
