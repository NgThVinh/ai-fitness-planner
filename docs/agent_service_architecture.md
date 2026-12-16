# Agent service architecture

Status: proposal, not yet implemented. The Concierge screen is demo-only today, so nothing
here migrates existing behaviour.

## Decision

The AI Agent module runs as a separate Python service built with Pydantic AI, behind the Rust
API. Rust stays the only writer of Goal, Journey, JourneyVersion and UserContext data.

This follows PRD section 10.1, which already places the Agent in its own module with a
versioned tool contract so it can be split out later. The split happens now rather than later
because the agent is greenfield.

## Shape

```text
Tauri client
   |  Bearer (user token)
   v
Rust API (Axum)  -- auth, accounts, domain, persistence, sync
   |  internal HTTP + SSE   (service credential + account id)
   v
Python Agent Service  -- conversation loop, LLM, tool selection, evals
   |  tool calls            (service credential + account id)
   +----------> Rust internal tool API --> PostgreSQL
```

Rust is the gateway. The Python service is internal-only: it never faces the internet and never
verifies user tokens. Rust resolves the account from verified `iss`/`sub` in
`backend/src/account.rs` and passes the account id inward. Streaming still works because Rust
proxies the SSE stream from Python to the client.

## Ownership

| Python service | Rust API |
|---|---|
| Conversation loop, prompts, tool selection | Auth, accounts, domain validation |
| LLM calls (Anthropic Messages API) | Persistence, sync, offline outbox |
| Retrieval, embeddings, evals, insights | Plan revision approval and activation |
| Conversation history (own schema, same Postgres, keyed by account id) | `crates/domain` client/server contract |

Conversation history is agent-owned, not domain data. PRD section 10.1 already says it is not a
source of truth for Goal, Journey or UserContext, so Python storing it is consistent.

## Contract

Two internal surfaces, versioned JSON with stable field names.

Rust to Python: `POST /internal/chat`

```json
{
  "contractVersion": 1,
  "accountId": "uuid",
  "conversationId": "uuid",
  "preferredLanguage": "vi",
  "timezone": "Asia/Ho_Chi_Minh",
  "messages": [{ "role": "user", "content": "..." }]
}
```

Response is `text/event-stream` with these events:

| Event | Payload |
|---|---|
| `text_delta` | `{ "text": "..." }` |
| `tool_call` | `{ "toolName": "...", "toolCallId": "..." }` |
| `tool_result` | `{ "toolName": "...", "toolCallId": "...", "ok": true }` |
| `proposal` | `{ "proposalId": "...", "kind": "...", "payload": {...} }` |
| `done` | `{ "conversationId": "...", "runId": "...", "usage": {...} }` |
| `error` | `{ "code": "...", "message": "..." }` |

Python to Rust: the PRD section 10.3 tool allowlist.

| Tool | Access | Rust endpoint |
|---|---|---|
| `get_today_plan` | read | `GET /internal/tools/today-plan` |
| `get_active_journey_summary` | read | `GET /internal/tools/journey-summary` |
| `get_relevant_context` | read | `GET /internal/tools/context` |
| `search_web` | external read | `POST /internal/tools/web-search` |
| `create_journey_draft` | draft write | `POST /internal/tools/journey-draft` |
| `propose_plan_revision` | draft write | `POST /internal/tools/plan-revision` |
| `save_confirmed_context` | confirmed write | `POST /internal/tools/context` |

Writes stay proposals. Python returns a candidate; Rust validates ownership, schema and schedule
conflicts, then commits with an operation id. `processed_operation` in
`backend/migrations/0001_identity.sql` already exists for exactly-once execution.

## Language policy

PRD section 10.4 applies unchanged. The service receives `preferredLanguage` from UserContext and
generates content in that language. It never infers language from the interface locale, and it
never rewrites stored content or original user text.

## Costs

- Two runtimes, two CI jobs, two deploy targets.
- Contract drift risk, mitigated by one JSON Schema both sides generate from plus contract tests.
- One more local process, so `docker/` gains a compose file with Postgres, Rust and Python.

## What this buys

- Evals in Python, which is the real lever on agent quality.
- Prompt iteration without recompiling Rust.
- No migration debt later, because the split happens now.

## Open questions

- Which model and provider the agent uses. The scaffold defaults to `anthropic:claude-opus-5-5`
  and is configured by environment variable.
- Whether conversation history lives in the same Postgres database or its own.
- Whether `search_web` runs in Rust or Python. The PRD lists it as an agent tool, so Python may
  call a search provider directly; the Rust endpoint above keeps the allowlist in one place.
