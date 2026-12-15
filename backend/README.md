# KINETIQ API foundation

Rust Axum service with SQLx PostgreSQL migrations. Currently only health endpoints are exposed. Authenticated account and Journey endpoints are not implemented.

## Run

Provide DATABASE_URL through the environment or secret manager. The service does not load .env files automatically. KINETIQ_BIND defaults to 127.0.0.1:8080. Set it to 0.0.0.0:8080 inside a container behind a TLS ingress.

Run `cargo run --manifest-path backend/Cargo.toml`. Startup connects to PostgreSQL and applies embedded migrations before binding. Connection and migration failures stop startup without logging connection strings.

GET /health/live reports process health. GET /health/ready checks database connectivity, returning 503 when unavailable. Shutdown closes the pool after HTTP requests complete.

## Tests

Run `cargo test --locked --manifest-path backend/Cargo.toml` for configuration and HTTP tests. Database tests are explicitly ignored without PostgreSQL. With DATABASE_URL pointing to a dedicated test database, run the same command with `-- --include-ignored`. CI provisions PostgreSQL and includes these tests. Tests apply migrations and roll back fixture transactions.

Migrations use LF line endings for consistent checksums. Keep shipped migrations immutable and append new files. Migration credentials currently require schema modification rights. Before production deployment, split the deployment migration role from the restricted application runtime role.

Identity is keyed by verified OIDC issuer and subject. Email is not an account identifier. The database schema does not authenticate HTTP requests. Provider token validation and authorization must land before enabling customer-data routes.
