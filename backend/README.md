# KINETIQ API foundation

Rust Axum service with SQLx PostgreSQL migrations. Health endpoints are public. Account, Journey, context and synchronization endpoints require configured signature verification. Mobile sign-in and client service integration remain pending. See [API contracts](../docs/backend_api.md).

## Run

Provide DATABASE_URL through the environment or secret manager. The service does not load .env files automatically. KINETIQ_BIND defaults to 127.0.0.1:8080. Set it to 0.0.0.0:8080 inside a container behind a TLS ingress.

Run `cargo run --manifest-path backend/Cargo.toml`. Startup connects to PostgreSQL and applies embedded migrations before binding. Connection and migration failures stop startup without logging connection strings.

GET /health/live reports process health. GET /health/ready checks database connectivity, returning 503 when unavailable. Shutdown closes the pool after HTTP requests complete.

## Tests

Run `cargo test --locked --manifest-path backend/Cargo.toml` for configuration and HTTP tests. Database tests are explicitly ignored without PostgreSQL. With DATABASE_URL pointing to a dedicated test database, run the same command with `-- --include-ignored`. CI provisions PostgreSQL and includes these tests. Tests apply migrations and roll back fixture transactions.

Migrations use LF line endings for consistent checksums. Keep shipped migrations immutable and append new files. Migration credentials currently require schema modification rights. Before production deployment, split the deployment migration role from the restricted application runtime role.

Identity is keyed by verified issuer and subject. Email is not an account identifier. Only verified bearer tokens can reach the account HTTP handler. Authentication creates the account and Vietnamese context defaults transactionally on first access.

## Authentication configuration

For automatic signing-key refresh, configure KINETIQ_AUTH_ISSUER, KINETIQ_AUTH_AUDIENCE and KINETIQ_AUTH_JWKS_URL. The JWKS URL must be a trusted HTTPS endpoint supplied by deployment configuration. Do not configure KEY_ID or PUBLIC_KEY_PATH in this mode. The API never follows key URLs supplied by tokens and does not perform issuer discovery.

The verifier supports RSA/RS256 verification keys of 2048–8192 bits. It caches a validated key set for ten minutes and may refresh on an unknown key ID, with a thirty-second minimum interval between attempts. Concurrent refreshes share one lock. Refresh requests have a five-second timeout, a 256 KiB response limit and no redirects. A valid refreshed set replaces the old set, including removed keys. Expired cached keys are not used after a failed refresh. Temporary key-provider failure returns AUTH_UNAVAILABLE. A fresh cached known key remains usable until its cache lifetime expires. This is signing-key refresh, not immediate per-token revocation.

The following static-key alternative remains available for controlled deployments.

Configure all four variables together to enable the account route.

| Variable | Meaning |
|---|---|
| KINETIQ_AUTH_ISSUER | Exact HTTPS issuer |
| KINETIQ_AUTH_AUDIENCE | Dedicated API audience, distinct from the mobile OAuth client ID |
| KINETIQ_AUTH_KEY_ID | Trusted RSA signing key ID |
| KINETIQ_AUTH_PUBLIC_KEY_PATH | Filesystem path to the trusted RSA public PEM |

With no variables, /v1/me returns 503 AUTH_UNAVAILABLE. Partial or invalid configuration stops startup. Missing or invalid tokens return 401 with a Bearer challenge. Verification accepts RS256 only, requires expiration/issuer/audience/subject, checks not-before when present, and allows 30 seconds of clock skew. Tokens cannot supply key URLs or choose algorithms. The endpoint never accepts a client-supplied account ID and returns no-store responses.

The provider must issue API access tokens with the configured audience. ID tokens are not accepted as API credentials. Provider selection, issuer discovery, token revocation and mobile authorization-code/PKCE integration remain pending. Static-key deployments require a public-key replacement and restart for rotation. PostgreSQL-backed tests have passed locally. JWKS transport and rotation tests use an isolated mock endpoint; live provider integration remains unverified.

The PEM files under tests/fixtures are synthetic public test material and must never be used in deployments. Deployment configuration should mount its provider public key separately.

## AI adapter

Set KINETIQ_AI_ENDPOINT to the complete Chat Completions URL, KINETIQ_AI_MODEL to a supported model and KINETIQ_AI_KEY to a backend secret. All three are required together. No default model or vendor is selected. Remote endpoints require HTTPS. Plain HTTP is limited to loopback for isolated development tests. Redirects are disabled and requests time out after 45 seconds.

POST /v1/conversations/{id}/messages accepts id and text. GET on that path returns saved turns. DELETE /v1/conversations/{id} removes the conversation without removing profile or plan data. Generation follows the stored AI language at request creation, with up to eight previous completed turns. No durable personal context is sent automatically.

The current adapter provides read-only conversation without web search or plan-write tools. It must not report an applied plan change. Generation is unavailable when provider configuration is absent. Interrupted turns retain user input and can be retried after their lease expires. There is a 60-attempt hourly account limit, including retries. Requests use store=false, but actual provider retention and compatibility must still be reviewed before live use.
