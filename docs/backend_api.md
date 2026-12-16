# Backend planning and synchronization API

All `/v1` routes require a verified API bearer token. They resolve ownership from the issuer/subject account mapping. No route accepts a user ID as authority. Error codes are stable strings and clients localize their presentation.

## Routes

| Method | Path | Result |
|---|---|---|
| GET | /v1/me | Account and generation preferences |
| GET | /v1/journeys | Up to 100 owned Journey summaries |
| GET | /v1/journeys/{id}/versions | Up to 100 snapshots, newest first |
| POST | /v1/planning/operations | Typed create, draft, approve, cancel or reschedule operation |
| GET | /v1/sync/pull?cursor={uuid} | Up to 100 ordered changes, next opaque cursor and hasMore |
| POST | /v1/sync/push | Ordered planning operation batch, maximum 50 |
| POST | /v1/sync/reschedule | Native PendingOperation reschedule contract |
| GET | /v1/context | Stored personal context and explicit purpose permissions |
| POST | /v1/context/operations | Context save/remove/clear, permission or preference change |

## Planning envelope

An operation has `operationId` and `change`. The latter has a snake_case `type` and camelCase `payload` fields. Supported types are `create`, `draft`, `approve`, `cancel` and `reschedule`. `backend/src/journey.rs` defines the exhaustive typed payloads.

Create stores a Goal, immutable GoalVersion and first draft snapshot. It does not activate automatically. Draft creates a new snapshot from the current active base and requires the expected server revision. Approval validates the snapshot again, checks its base, supersedes the old version and writes PlanRevision atomically. Cancellation affects only drafts. Retrying the same operation returns the original acknowledgement. Reusing its ID with another payload returns OPERATION_REUSED.

Complete snapshot content is typed by `kinetiq_domain::plan::PlanContent`. It contains phases, UTC session starts, exercise doses, guidance and source metadata. Schedule timezone uses an IANA identifier. Calendar bounds, IDs, overlaps and doses are validated. External sources require HTTPS and are labelled web_unreviewed. These snapshots are stored as typed JSON documents with relational ownership and version references. Child validation occurs in shared domain services. They are not yet normalized into independent SQL phase/session/guidance tables.

## Synchronization

Cursor tokens are scoped to one account and expire after 30 days. SYNC_RESET_REQUIRED means the client must bootstrap again while preserving pending local work. Pull from an empty cursor returns the retained account change feed. Follow hasMore until false.

Batch push stops after the first failed operation. Entries after the failure are unprocessed and remain queued. Accepted writes and change-feed entries share a transaction. The native reschedule adapter accepts the durable Tauri contract and applies only an explicitly requested single-session start change, preserving other snapshot content. Server conflicts preserve the active plan.

The native client has transactional pending-operation storage, conflict marking and acknowledgement persistence. A running network worker, login/token storage, full snapshot bootstrap and conflict UI remain to implement. This API alone does not establish end-to-end mobile synchronization.

## Context and privacy

Context operations use the same operationId/change envelope, with types `save`, `remove`, `clear`, `permission` and `preferences`. Personal context is restricted to the implemented ordinary fitness/habit keys. Purposes are planning, exercise_adaptation and nutrition_guidance. Saving does not automatically grant a new purpose. Retrieval requires an explicit grant and current validity.

Revocation immediately removes records from backend personalization retrieval. Clear removes records and permissions while preserving generation language. Deleted IDs receive tombstones. Stale operations cannot recreate deleted records. Deduplication stores a SHA-256 request digest for context writes rather than retaining personal values in its operation ledger. Context change-feed entries contain metadata and instruct clients to refresh authorized records.

## Local verification and deployment

The backend PostgreSQL tests have been exercised locally against portable PostgreSQL 17.12 on a loopback-only test instance. CI also provisions PostgreSQL and runs ignored database tests explicitly. Set DATABASE_URL to a dedicated test database and run `cargo test --locked --manifest-path backend/Cargo.toml -- --include-ignored`.

`compose.yaml` and `backend/Dockerfile` provide a local deployment template. Configure POSTGRES_PASSWORD and DATABASE_URL, using `database` as the URL hostname and URL-encoding password characters where required. Run `docker compose up --build` when Docker is available. No deployment or Docker image build has been performed in this environment. Authentication remains disabled in the template until all four provider variables and a trusted public key mount are configured.

Remaining release work includes provider integration/rotation, mobile sign-in, AI/search providers, frontend integration, account export/deletion workflows, detailed pagination, observability, production signing, physical-device validation and iOS tooling. Image tags should be pinned to reviewed digests in the production deployment.
