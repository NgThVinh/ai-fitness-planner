"""Agent behaviour tests. No network: the model is replaced and the tool API is a fake."""

from typing import Any

import pytest
from pydantic_ai.models.test import TestModel

from kinetiq_agent.agent import AgentDeps, build_agent
from kinetiq_agent.config import Settings


class FakeTools:
    """Stands in for the Rust internal tool API."""

    def __init__(self) -> None:
        self.calls: list[tuple[str, tuple[Any, ...]]] = []

    async def today_plan(self, account_id: str, timezone: str) -> Any:
        self.calls.append(("today_plan", (account_id, timezone)))
        return {"sessions": [{"title": "Upper Body", "time": "18:00"}]}

    async def journey_summary(self, account_id: str) -> Any:
        self.calls.append(("journey_summary", (account_id,)))
        return {"goal": "Xây thói quen tập luyện", "activeVersion": "v4"}

    async def relevant_context(self, account_id: str, intent: str) -> Any:
        self.calls.append(("relevant_context", (account_id, intent)))
        return {"items": []}

    async def web_search(self, account_id: str, query: str, purpose: str) -> Any:
        self.calls.append(("web_search", (account_id, query, purpose)))
        return {"results": []}

    async def journey_draft(self, account_id: str, goal: str, constraints: dict[str, Any]) -> Any:
        self.calls.append(("journey_draft", (account_id, goal)))
        return {"proposalId": "draft-1", "status": "draft"}

    async def plan_revision(self, account_id: str, change_request: dict[str, Any]) -> Any:
        self.calls.append(("plan_revision", (account_id,)))
        return {"proposalId": "revision-1", "status": "proposed"}

    async def save_context(self, account_id: str, candidate: dict[str, Any], purpose: str) -> Any:
        self.calls.append(("save_context", (account_id, purpose)))
        return {"proposalId": "context-1", "status": "confirmed"}


def deps(tools: FakeTools) -> AgentDeps:
    return AgentDeps(account_id="acct-1", preferred_language="vi", timezone="Asia/Ho_Chi_Minh", tools=tools)  # type: ignore[arg-type]


@pytest.fixture
def agent():
    return build_agent(Settings())


async def test_read_tool_receives_the_account_id_from_deps(agent):
    tools = FakeTools()
    with agent.override(model=TestModel(call_tools=["get_today_plan"])):
        await agent.run("What do I train today?", deps=deps(tools))
    assert tools.calls == [("today_plan", ("acct-1", "Asia/Ho_Chi_Minh"))]


async def test_write_tool_records_a_proposal_and_never_claims_it_applied(agent):
    tools = FakeTools()
    context = deps(tools)
    with agent.override(model=TestModel(call_tools=["propose_plan_revision"])):
        result = await agent.run("Move Friday to Saturday", deps=context)
    assert tools.calls == [("plan_revision", ("acct-1",))]
    assert context.proposals == [
        {
            "proposalId": "revision-1",
            "kind": "plan_revision",
            "payload": {"proposalId": "revision-1", "status": "proposed"},
        }
    ]
    assert "not applied" in result.output


async def test_tool_api_failure_surfaces_instead_of_being_invented(agent):
    class Broken(FakeTools):
        async def today_plan(self, account_id: str, timezone: str) -> Any:
            raise RuntimeError("Rust API unreachable")

    with (
        agent.override(model=TestModel(call_tools=["get_today_plan"])),
        pytest.raises(RuntimeError, match="unreachable"),
    ):
        await agent.run("What do I train today?", deps=deps(Broken()))
