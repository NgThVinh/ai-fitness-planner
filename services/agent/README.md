# KINETIQ AI Agent service

Python service that runs the Concierge conversation loop. It sits behind the Rust API, which
authenticates users and owns all domain data. See
[docs/agent_service_architecture.md](../../docs/agent_service_architecture.md) for the design.

## Run

```bash
cd services/agent
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -e . --group dev
.venv/bin/python -m kinetiq_agent
```

The service listens on `127.0.0.1:8090` and exposes `POST /internal/chat` plus `GET /health/live`.

## Configuration

All settings use the `KINETIQ_AGENT_` prefix and can come from the environment or a local `.env`.

| Variable | Default | Meaning |
|---|---|---|
| `KINETIQ_AGENT_MODEL` | `anthropic:claude-opus-5-5` | Pydantic AI model string |
| `KINETIQ_AGENT_RUST_API_URL` | `http://127.0.0.1:8080` | Rust API base URL |
| `KINETIQ_AGENT_SERVICE_TOKEN` | empty | Shared secret for the Rust API hop |
| `KINETIQ_AGENT_CONTRACT_VERSION` | `1` | Internal contract version |
| `KINETIQ_AGENT_REQUEST_TIMEOUT_SECONDS` | `30` | Timeout for Rust tool calls |
| `KINETIQ_AGENT_MAX_HISTORY_MESSAGES` | `40` | History trim threshold |

The model provider key is read by Pydantic AI itself, for example `ANTHROPIC_API_KEY`.

## Tests

```bash
.venv/bin/python -m pytest -q
```

Tests replace the model with `TestModel` and the Rust API with a fake, so they need no network
and no credentials.

## Boundaries

- This service never writes domain data. Write tools return proposals; the Rust API validates and
  commits them.
- The account id always arrives from Rust. The model never supplies or changes it.
- Content language comes from `preferredLanguage` in the request, which Rust reads from
  UserContext. The service never infers language from the interface.
