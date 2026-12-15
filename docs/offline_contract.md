# Offline contract v1

This is the baseline for a shared Rust domain crate. Existing presentation DTOs remain compatible until domain integration.

The first executable family is `reschedule` in `crates/domain`. Its time values use UTC Unix seconds. The schedule projection carries a base server revision and candidate UUID, but never assigns a new authoritative revision. Native storage persists this projection and its pending operation in `offline_operation` using one transaction. Other operation families, authentication, complete Journey snapshots and server reconciliation remain unimplemented.

## Identity and ownership

Use client-generated UUIDs for records, candidate versions, exercise instances, devices and operations. Translated labels and array positions cannot identify records. Server authentication establishes ownership for every request.

Goal owns immutable GoalVersions. Journey owns JourneyVersions containing phases, schedule and guidance. Child references stay within their version. Activated content is immutable and only one version is active.

## Local write and acknowledgement

Persist each candidate mutation and outbox operation atomically before publishing local state. Operations contain contractVersion, operationId, deviceId, aggregateId, operationType, expectedServerRevision, baseVersionId, dependencyOperationIds, a typed payload and createdAt. Authenticated transport determines account ownership.

Operation families cover drafts, approval/rejection, Goal changes, context, permissions and notes. Define executable payload schemas before enabling each family.

Deduplicate server execution by account and operationId. Commit the mutation and stored acknowledgement together. Return accepted, conflict or rejected with correlationId and resulting revision or structured error. Retry transport failures without discarding local work.

Only the server assigns authoritative sequential version numbers. Local candidates retain UUIDs. Initial activation and significant changes require explicit approval. Activation atomically supersedes the previous version, updates the pointer and records PlanRevision.

## Synchronization and conflicts

Pull changes using an opaque account-scoped cursor, including deletion markers. Apply changes and cursor in one transaction. Cursor reset downloads a fresh authorized snapshot while preserving pending edits. Sync on foreground, connectivity recovery and explicit retry with bounded backoff.

Keep the last approved snapshot recoverable. Default pending edits appear with a pending-sync status. Same-object conflicts require review. Independently changed objects can rebase only after domain validation. No silent last-write-wins for Journeys.

Permission restrictions apply immediately on-device. Prioritize revocations and prevent stale operations from resurrecting deleted context. Conflicting grants stay restricted until resolved.

AI and search require connectivity. Unsent chat stays a draft without automatic submission. Resolve AI language from UserContext when creating a request. Preserve saved content language and original user text.

## Acceptance scenarios

1. Offline reschedule survives termination and restart, then creates one revision.
2. Lost acknowledgement and replay return the original result.
3. Concurrent same-workout edits preserve both intentions for review.
4. Concurrent approval preserves one active version and consistent history.
5. Revocation stops local context retrieval before sync.
6. Stale-device sync cannot recreate remotely deleted context.
7. Expired authentication preserves pending work for reauthentication.
8. Invalid AI output leaves the current plan intact.
9. Cursor reset preserves local drafts.
10. Time passing never establishes workout completion or absence.
