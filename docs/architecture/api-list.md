# API List: Standard API boilerplate and libraries

Companion of [PRD](../prd.md). The PRD holds the rules and the reasons; this file holds the endpoint contract. Changes are logged in the PRD changelog. Once each application's `openapi.json` is generated, link it here and keep only what it cannot show.

`/auth/*` is served by the Auth Service, `/products` by the Boilerplate. Both serve `/openapi.json` and `/docs`.

| Method | Path | Auth | Caller | Purpose | PRD req |
|---|---|---|---|---|---|
| `POST` | `/auth/register` | public | API client | Register a user | 28 |
| `POST` | `/auth/login` | public | API client | Start a Session | 28 |
| `POST` | `/auth/refresh` | public, with a refresh token | API client | Exchange the refresh token | 19, 20 |
| `POST` | `/auth/logout` | authenticated | API client | Logout: end this Session | 29 |
| `POST` | `/auth/terminate` | authenticated | API client | Terminate: end all Sessions | 29 |
| `POST` | `/products` | `products:add` | API client | Add | 23 |
| `GET` | `/products` | `products:list` | API client | List | 14, 23, 26 |
| `GET` | `/products/:id` | `products:read` | API client | Read | 23, 25 |
| `PATCH` | `/products/:id` | `products:update` | API client | Update | 24 |
| `DELETE` | `/products/:id` | `products:soft-delete` | API client | Soft Delete | 25 |
| `POST` | `/products/:id/restore` | `products:restore` | API client | Restore | 25 |
| `DELETE` | `/products/:id/permanent` | `products:hard-delete` | API client | Hard Delete | 25 |
| `GET` | `/openapi.json` | public | developer | API Contract; off in production | 35 |
| `GET` | `/docs` | public | developer | Swagger UI; off in production | 35 |

The access token is sent as `Authorization: Bearer <token>`. `X-Request-Id` is optional on every request.

## Standard Response

```json
{ "data": {}, "meta": { "requestId": "..." } }
```

```json
{
  "error": {
    "code": "INVALID_QUERY",
    "message": "Query is invalid",
    "details": [{ "field": "filter[price][gte]", "message": "Must be a number" }]
  },
  "meta": { "requestId": "..." }
}
```

Add answers `201`. Every other success answers `200`.

## Error codes

These apply to every endpoint. The sections below list only what is specific to one.

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | body or path parameter is invalid |
| 400 | `INVALID_QUERY` | Filter, Sort, pagination or another query parameter is invalid |
| 401 | `UNAUTHENTICATED` | token is missing, invalid or expired; login failed |
| 403 | `FORBIDDEN` | the Actor lacks the Privilege |
| 404 | `NOT_FOUND` | the record or path does not exist |
| 409 | `CONFLICT` | a unique value is taken; Restore or Hard Delete on a record that is not soft-deleted |
| 500 | `INTERNAL_ERROR` | unexpected error |

## Filter, Sort and pagination

```
filter[<field>][<operator>]=<value>
sort=<field>,-<field>
page=<number>&limit=<number>
```

### Operators

| Operator | Meaning | Example |
|---|---|---|
| `eq` | equal to | `filter[status][eq]=active` |
| `neq` | not equal to | `filter[status][neq]=draft` |
| `gt`, `gte` | greater than, at least | `filter[price][gte]=1000` |
| `lt`, `lte` | less than, at most | `filter[price][lte]=5000` |
| `in` | one of | `filter[status][in]=active,draft` |
| `nin` | none of | `filter[status][nin]=draft,sold` |
| `contains` | contains the text | `filter[name][contains]=kopi` |
| `startsWith` | starts with the text | `filter[name][startsWith]=ko` |
| `endsWith` | ends with the text | `filter[name][endsWith]=susu` |
| `isNull` | is empty, or is not | `filter[<field>][isNull]=true` |

| Field type | Allowed operators |
|---|---|
| string | `eq` `neq` `in` `nin` `contains` `startsWith` `endsWith` `isNull` |
| number, date | `eq` `neq` `gt` `gte` `lt` `lte` `in` `nin` `isNull` |
| enum, ID | `eq` `neq` `in` `nin` `isNull` |
| boolean | `eq` `neq` `isNull` |

### Filter rules

- All Filters must hold (AND). For OR on one field, use `in`.
- The operator is required: `filter[status]=active` is rejected.
- `eq`, `neq`, `in` and `nin` respect letter case.
- Text search ignores letter case, and treats `%` and `_` as ordinary characters.
- `neq` and `nin` do not return records whose value is `NULL`.
- Values of `in` and `nin` are separated by commas, so a value cannot contain a comma.
- Dates use ISO 8601. The `+` of a time zone offset must be written `%2B`.
- Booleans anywhere in the query string accept `true` or `1`, and `false` or `0`.

### Sort rules

- Text sorts without regard to letter case.
- A plain field sorts ascending, `-` sorts descending. Fields apply in the order written.
- `NULL` always comes last.
- `id` is always added as the last Sort field, so that the order is stable.
- Without `sort`, the order is `-createdAt`.

### Pagination rules

- `limit` defaults to 20 and is at most 100.
- `meta.pagination` holds `page`, `limit`, `total` and `totalPages`.

### Rejected with `400 INVALID_QUERY`

An undeclared field, an operator the field type does not allow, a value of the wrong type, or the same field and operator given twice.

### Recipes

| Need | Query |
|---|---|
| Price range | `filter[price][gte]=1000&filter[price][lte]=5000` |
| All of December 2026, UTC | `filter[createdAt][gte]=2026-12-01T00:00:00Z&filter[createdAt][lt]=2027-01-01T00:00:00Z` |
| Newest first | `sort=-createdAt` |
| Cheapest, then name A to Z | `sort=price,name` |
| Combined | `filter[status][eq]=active&filter[name][contains]=kopi&sort=-createdAt` |

## `POST /auth/register`

**Request:** body `email`, `password` (at least 12 characters).

**Response `201`:** the user's `id`, `email` and `role`.

**Errors:** `409` when the email is taken.

## `POST /auth/login`

**Request:** body `email`, `password`.

**Response `200`:**

```json
{ "data": { "accessToken": "...", "refreshToken": "..." }, "meta": { "requestId": "..." } }
```

**Errors:** `401` when the email or password is wrong.

## `POST /auth/refresh`

**Request:** body `refreshToken`.

**Response `200`:** a new access token and a new refresh token, in the same shape as login.

**Errors:** `401` when the token is unknown, expired or already used. Reuse after 10 seconds also ends the Session.

## `POST /auth/logout`

**Request:** no body. The Session is identified by the Session ID inside the access token.

**Response `200`:** `data` is `null`.

## `POST /auth/terminate`

**Request:** no body.

**Response `200`:** `data` is `null`.

## `POST /products`

**Request:** body `sku`, `name`, `price`, `status` (optional, default `draft`). Any other field answers `400`.

**Response `201`:** the product, with the columns in [schemas.md#products](schemas.md#products).

**Errors:** `409` when the `sku` is taken, also by a soft-deleted product.

## `GET /products`

**Request:** query `filter`, `sort`, `page`, `limit` as described above, and `deleted` (boolean, default `false`). With `deleted=true` only soft-deleted products are listed, and `products:restore` is required.

| Field | Type | Filter | Sort |
|---|---|---|---|
| `sku`, `name` | string | yes | yes |
| `price` | number | yes | yes |
| `status` | enum | yes | yes |
| `createdAt`, `updatedAt` | date | yes | yes |
| `createdBy` | ID | yes | no |

**Response `200`:** `data` is an array of products, and `meta.pagination` is present.

## `GET /products/:id`

**Response `200`:** the product.

**Errors:** `404` also when the product is soft-deleted.

## `PATCH /products/:id`

**Request:** body with any of `sku`, `name`, `price`, `status`. Only the fields sent are changed. Any other field answers `400`.

**Response `200`:** the product.

**Errors:** `409` when the `sku` is taken.

## `DELETE /products/:id`

**Response `200`:** the product.

## `POST /products/:id/restore`

**Response `200`:** the product.

**Errors:** `409` when the product is not soft-deleted.

## `DELETE /products/:id/permanent`

**Response `200`:**

```json
{ "data": { "id": "..." }, "meta": { "requestId": "..." } }
```

**Errors:** `409` when the product is not soft-deleted.
