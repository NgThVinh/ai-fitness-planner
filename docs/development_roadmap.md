# Development roadmap

The approved direction is an Android private beta, then iOS and public readiness. One developer is assumed. The backend owns account data with full offline manual editing and synchronization.

## Foundation progress

| Task | State | Remaining work |
|---|---|---|
| A01 Build and CI baseline | Partial | Hosted CI and reproducible Android release validation |
| A02 Explicit demo mode | Implemented | Simulated flows remain gated until real services exist |
| A03 Empty and missing states | Partial | Detailed editor states follow their services |
| A04 Storage isolation | Partial | Authenticated per-account isolation requires Phase B |
| A05 Domain/sync contract | Partial | Shared typed rescheduling contract and validation tests implemented. Remaining operation families and server conflict reconciliation follow their services. |

## Remaining milestones

| Phase | Deliverable | Acceptance gate |
|---|---|---|
| B Identity and domain | Rust API, managed identity, PostgreSQL, account storage, snapshots | Ownership and atomic activation enforced |
| C Offline synchronization | Transactional outbox, idempotency, incremental pull, conflicts | Offline reschedule survives restart and syncs exactly once |
| D Manual product | Goals, context, workouts, phases, guidance, diff, approval, history | Supported edits persist and synchronize |
| E AI product loop | Conversations, tools, retrieval, generation and adaptation | New user generates and approves a plan; failures preserve it |
| F Android beta | Security, privacy, E2E, device testing, signing, recovery | PRD sections 12 and 19 pass |
| G iOS/public | Platform parity, privacy review, load/recovery, distribution | Release gates pass on both platforms |
| H Improvements | Reminders, reviews, context history and evidence-based insights | Prioritized from beta feedback |

Authentication provider, hosting region, operating budget and AI/search providers remain unresolved. No infrastructure has been provisioned. Pending edits shown immediately, online-only AI/search and keeping preview data local remain planning defaults awaiting product confirmation.

The shared crate in `crates/domain` implements UUID identities, version checks and deterministic rescheduling validation. The native offline service saves a schedule candidate projection and its queued operation atomically, rejects changed operation-ID reuse, and preserves pending work across database reopening. The service is deliberately not exposed through Tauri commands until authenticated account ownership exists. These are local persistence primitives, not a working network synchronization feature.

Next work should establish the authenticated backend and full Journey snapshot persistence before wiring offline editing into the UI. Availability screens do not represent completed customer workflows.

## Backend foundation

The `backend` crate now contains an Axum API with bounded PostgreSQL pooling, startup migrations, configuration validation, liveness/readiness endpoints and graceful shutdown. Its first migration establishes verified issuer/subject identity mapping, user context preferences and account-scoped operation acknowledgements. Business endpoints remain unregistered until identity verification exists.

Configuration and HTTP tests run locally. PostgreSQL migration and constraint tests require a dedicated database and are included in the new CI PostgreSQL job. They have not been executed locally because PostgreSQL and Docker are unavailable. Hosted CI, live database startup and deployment remain unverified. See `backend/README.md` for commands and limitations.

## Identity boundary

GET /v1/me now verifies RS256 bearer tokens against a configured issuer, dedicated API audience and trusted public key before resolving account data. Account creation and default context storage share a transaction. Local tests cover claim/signature rejection and protected-route behavior. The database integration suite also covers stable issuer/subject resolution and distinct issuers. It remains pending PostgreSQL execution.

The current adapter uses a static key. Identity-provider selection, live issuer/JWKS integration and rotation, revocation behavior, mobile PKCE login and secure token storage remain pending. No production provider or credential was selected or provisioned.

## Journey, synchronization and context services

Journey creation, typed full-content snapshots, revision drafts, explicit approval, cancellation and single-session rescheduling are implemented behind authentication. Transactions enforce ownership, one active version, stale-base checks, immutable activated content and operation deduplication. Snapshot content currently uses typed JSON with relational Goal/Journey/version references. Full child-table normalization and Goal-edit workflows remain pending.

The account change feed supports scoped, expiring opaque cursors and bounded pull pages. Ordered planning batch submission stops on the first failure. The server accepts the same rescheduling contract persisted by the native offline service. Native acknowledgement handling atomically updates accepted schedule projections and queue status. The client network worker, authenticated bootstrap and conflict UI remain pending.

Context storage, purpose permissions, revocation, deletion tombstones and independent preferences are implemented. Context deduplication retains request digests instead of deleted personal values. Personalization retrieval filters by granted purpose and validity. All new PostgreSQL lifecycle, concurrent approval, isolation, idempotency, sync-cursor and context-privacy tests have now passed locally against portable PostgreSQL 17.12. This supersedes the earlier local database verification limitation.

See [backend API](backend_api.md) for exact interfaces and limitations. A non-root container and Compose development template are included but have not been built here. AI/search integration, live identity-provider setup, frontend service integration, operational release checks and iOS remain incomplete.

Latest verification passed 16 backend tests including PostgreSQL and authenticated HTTP integration, 11 shared-domain tests, 15 native tests, 30 frontend tests and TypeScript checking. The PostgreSQL suite also passed on a freshly created database. Verification recovered from exhausted disk space by removing disposable backend/domain build caches and the PostgreSQL download archive. Test debug symbols are disabled in the backend profile to prevent oversized Windows PDB output. The temporary database was stopped after verification.

## Conversation milestone

A configurable Chat Completions-compatible HTTP adapter now supports persistent, account-scoped conversations. It uses backend-only credentials, request/response size limits, timeout and redirect restrictions. Message retries preserve saved results and original generation language. A database lease prevents overlapping generation in one conversation, and attempt-based usage limits include retries. Conversation deletion cannot restore a pending response after its row was removed.

The adapter and conversation service have passed local mock-provider and PostgreSQL tests. This is read-only conversation functionality. Streaming, planning tools, web retrieval, content generation/evaluation and frontend integration remain pending. No live model endpoint or production credential has been configured or called.

## Signing-key refresh milestone

The authentication boundary now also supports a deployment-configured HTTPS JWKS endpoint, without selecting a provider. It validates RS256 key metadata and size, caches and atomically replaces key sets, backs off unknown-key refreshes, rejects expired-cache use during outages and preserves issuer/audience validation. Mock transport, signed-token, rotation, removal and outage tests cover this path. Static PEM configuration remains supported. Issuer discovery, per-token revocation, mobile PKCE and secure token storage remain pending.

## Native PKCE protocol core

The new `crates/auth` library implements authorization URL generation and an expiring, single-use callback state machine with S256 PKCE. It uses operating-system randomness and zeroizing buffers for verifier/code material. Unit tests cover the standard challenge vector, callback substitution, state mismatch, duplicates, expiry, denial and replay. CI runs this independent crate. This core is not yet wired to Tauri, provider token exchange or secure token persistence. The profile sign-in UI remains unavailable until those adapters are implemented and verified.

## Native token transport

The auth crate now exchanges accepted authorization codes through a bounded HTTPS client, validates API identity via the configured account endpoint and handles refresh-token rotation. Sessions keep credentials in native memory, bind refresh to the original provider/API configuration and reject account changes. Mock OAuth/API tests cover form fields, malformed tokens, redirects, provider errors and refresh behavior. This supersedes the token-exchange limitation above. Tauri wiring, protected persistent storage, serialized refresh coordination and actual provider/device verification remain pending.

## Android sign-in integration

The native app now connects the PKCE and token transport libraries to system-browser sign-in and a restricted custom-scheme callback. Typed IPC exposes only account status and sign-in/local-sign-out actions. Exchange, refresh and logout are serialized. Substituted callbacks preserve the valid pending flow; cancellation, process restart and local logout cannot restore a session from a late callback. Profile provides Vietnamese/English account states without fixtures. Provider endpoints and public client configuration are native build settings; unconfigured and desktop builds leave sign-in unavailable.

This supersedes the native-wiring and refresh-coordination limitations above. Sessions are intentionally memory-only. Protected credential persistence, provider revocation/logout, account data bootstrap, outbox integration, live provider/device verification and desktop callback forwarding remain incomplete. Local logout leaves the identity provider's browser session intact. Configuration details are in [native authentication](../crates/auth/README.md).

Verification: production frontend build, 30 frontend tests, 17 native tests and an x86_64 Android NDK cross-check passed. Chrome checks covered 320/390/1024-pixel layouts, Vietnamese/English switching and sign-in/cancel/status-update/local-logout interactions using a synthetic native bridge. No live provider login or physical-device callback was exercised.
