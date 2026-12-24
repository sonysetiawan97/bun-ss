# A separate Auth Service with asymmetric tokens

The Boilerplate is copied for every new microservice, so login lives in its own Auth Service that runs once, instead of being copied along with its user tables. Access tokens are signed with ES256: only the Auth Service holds the private key, and every other service verifies with the public key. With HS256, each service would hold the shared secret, and one leaked service could forge tokens for all of them.

## Consequences

- The two applications never import each other and never share a database, so the Auth Service can be moved out or replaced.
- Other services know a user only by the `id` and Role in the token.
- Replacing the key pair means updating the public key in every service. Publishing it through an endpoint (JWKS) is left for later.
