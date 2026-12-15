# Development roadmap

The approved direction is an Android private beta, then iOS and public readiness. One developer is assumed. The backend owns account data with full offline manual editing and synchronization.

## Foundation progress

| Task | State | Remaining work |
|---|---|---|
| A01 Build and CI baseline | Partial | Hosted CI and reproducible Android release validation |
| A02 Explicit demo mode | Implemented | Simulated flows remain gated until real services exist |
| A03 Empty and missing states | Partial | Detailed editor states follow their services |
| A04 Storage isolation | Partial | Authenticated per-account isolation requires Phase B |
| A05 Domain/sync contract | Specified | Shared executable Rust contracts and conflict tests |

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

Next work should implement the shared domain contract and authenticated backend. Availability screens do not represent completed customer workflows.
