# bun-ss

A boilerplate for microservice HTTP APIs with clean architecture, together with the reusable libraries it is built from and the service that handles login.

## Language

### Building blocks

**Boilerplate**:
The example application, `api`, that every new service is copied from. It wires the libraries together and shows the standard operations on one resource.
_Avoid_: Template, starter, framework

**Auth Service**:
The application, `auth`, that registers users, keeps their Sessions and issues tokens for all other services. It runs once and is not copied.
_Avoid_: Login module, identity provider, SSO

**Library**:
A package that can be installed on its own in any project, without the boilerplate or the other libraries.
_Avoid_: Module, plugin, core

### HTTP

**Standard Request**:
The uniform way to read and validate the body, path parameters and query string of a request into typed data, together with its request ID.
_Avoid_: DTO, payload wrapper

**Standard Response**:
The one JSON shape every endpoint answers with: either `data` or `error`, plus `meta`.
_Avoid_: Result wrapper, API result

**API Contract**:
The OpenAPI document that states every endpoint's request, response and required Privilege.
_Avoid_: Swagger, API docs, spec

### Standard operations

**Add**:
To store a new record.
_Avoid_: Create, insert, store

**List**:
To fetch many records of one resource.
_Avoid_: Read all, find all, index

**Read**:
To fetch exactly one record by its ID.
_Avoid_: Get, find, detail, show

**Update**:
To change an existing record.
_Avoid_: Edit, modify

**Soft Delete**:
To mark a record as deleted, with the time and the person responsible, while its data stays stored. Ordinary List and Read no longer show it.
_Avoid_: Archive, deactivate, trash

**Restore**:
To undo a Soft Delete, so that the record is visible again.
_Avoid_: Undelete, recover

**Hard Delete**:
To remove a soft-deleted record permanently. A record that is not soft-deleted cannot be hard-deleted.
_Avoid_: Purge, destroy, force delete

### Listing

**Filter**:
A condition on one field, made of a field, an operator and a value, that limits which records List shows. All filters in one request must hold.
_Avoid_: Search, where, criteria

**Sort**:
The ordered set of fields, each ascending or descending, that decides the order of records in List.
_Avoid_: Order by, ordering

### Accountability

**Actor**:
The person or system on whose behalf an operation runs.
_Avoid_: Current user, principal, requester

**Role**:
A named set of Privileges. Every user has exactly one.
_Avoid_: Group, user type, level

**Privilege**:
Permission to run one operation on one resource, such as Hard Delete on products.
_Avoid_: Permission, scope, right

**Audit Fields**:
The time and Actor of a record's Add, latest Update and Soft Delete, carried by every resource.
_Avoid_: Timestamps, metadata

### Sessions

**Session**:
One user's login on one device, lasting until Logout, Terminate or expiry.
_Avoid_: Login, device, connection

**Logout**:
To end the current Session only.
_Avoid_: Sign out, revoke

**Terminate**:
To end all Sessions of a user at once, the current one included.
_Avoid_: Logout all, force logout, revoke all
