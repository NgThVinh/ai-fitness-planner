"""HTTP contract tests: SSE framing, auth and version checks. No network, no real model."""

import json
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic_ai.models.test import TestModel

from kinetiq_agent.config import Settings
from kinetiq_agent.main import create_app
from kinetiq_agent.tools_api import ToolApiError


class FakeTools:
    async def today_plan(self, account_id: str, timezone: str) -> Any:
        return {"sessions": []}

    async def journey_summary(self, account_id: str) -> Any:
        return {"goal": "goal"}

    async def relevant_context(self, account_id: str, intent: str) -> Any:
        return {"items": []}

    async def web_search(self, account_id: str, query: str, purpose: str) -> Any:
        return {"results": []}

    async def journey_draft(self, account_id: str, goal: str, constraints: dict[str, Any]) -> Any:
        return {"proposalId": "draft-1"}

    async def plan_revision(self, account_id: str, change_request: dict[str, Any]) -> Any:
        return {"proposalId": "revision-1"}

    async def save_context(self, account_id: str, candidate: dict[str, Any], purpose: str) -> Any:
        return {"proposalId": "context-1"}


class BrokenTools(FakeTools):
    async def today_plan(self, account_id: str, timezone: str) -> Any:
        raise ToolApiError("Rust API unreachable")


def client(tools: Any = None, **overrides: Any) -> TestClient:
    settings = Settings(**overrides)
    app = create_app(settings, tools or FakeTools(), model=TestModel())
    return TestClient(app)


def body(**overrides: Any) -> dict[str, Any]:
    payload = {
        "contractVersion": 1,
        "accountId": "acct-1",
        "conversationId": "conv-1",
        "preferredLanguage": "vi",
        "timezone": "Asia/Ho_Chi_Minh",
        "messages": [{"role": "user", "content": "What do I train today?"}],
    }
    payload.update(overrides)
    return payload


def events(response: Any) -> list[tuple[str, dict[str, Any]]]:
    parsed: list[tuple[str, dict[str, Any]]] = []
    for block in response.text.strip().split("\n\n"):
        name = next(line[7:] for line in block.splitlines() if line.startswith("event: "))
        data = next(line[6:] for line in block.splitlines() if line.startswith("data: "))
        parsed.append((name, json.loads(data)))
    return parsed


def test_health_is_public():
    assert client().get("/health/live").json() == {"status": "ok"}


def test_chat_streams_text_and_a_terminal_done_event():
    response = client().post("/internal/chat", json=body())
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["cache-control"] == "no-store"
    names = [name for name, _ in events(response)]
    assert "text_delta" in names
    assert names[-1] == "done"
    done = events(response)[-1][1]
    assert done["conversationId"]
    assert done["runId"]
    assert set(done["usage"]) == {"inputTokens", "outputTokens", "requests", "toolCalls"}


def test_service_token_is_enforced_when_configured():
    guarded = client(service_token="secret")
    assert guarded.post("/internal/chat", json=body()).status_code == 401
    ok = guarded.post("/internal/chat", json=body(), headers={"Authorization": "Bearer secret"})
    assert ok.status_code == 200


def test_unsupported_contract_version_is_rejected():
    assert client().post("/internal/chat", json=body(contractVersion=99)).status_code == 400


def test_tool_failure_becomes_an_error_event_not_a_fabricated_answer():
    response = client(BrokenTools()).post("/internal/chat", json=body())
    parsed = events(response)
    assert parsed[-1][0] == "error"
    assert parsed[-1][1]["code"] == "TOOL_UNAVAILABLE"


def test_missing_messages_are_rejected():
    assert client().post("/internal/chat", json=body(messages=[])).status_code == 422


@pytest.mark.parametrize("language", ["vi", "en"])
def test_preferred_language_is_accepted_and_passed_through(language: str):
    response = client().post("/internal/chat", json=body(preferredLanguage=language))
    assert response.status_code == 200
    assert events(response)[-1][0] == "done"
