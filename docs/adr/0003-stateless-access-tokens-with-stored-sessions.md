# Stateless access tokens with stored sessions

Access tokens are short-lived JWTs that are verified without a database query or a call to another service ([ADR 0005](0005-separate-auth-service-with-asymmetric-tokens.md)), while refresh tokens belong to a session stored in the database, one per device. We considered a fully stateless design with JWT refresh tokens, but a stolen one could not be revoked before it expired, and logging out a single device would be impossible.

## Consequences

- After a session ends, an access token already issued keeps working until it expires, at most 15 minutes by default.
- Only a hash of the refresh token is stored, so a database leak does not expose usable tokens.
