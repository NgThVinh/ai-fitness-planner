"""The KINETIQ Concierge agent.

One agent, a fixed tool allowlist from PRD section 10.3, and no autonomous behaviour. Writes are
proposals: the tools return candidates and the Rust API decides whether to commit them.
"""

from dataclasses import dataclass, field
from typing import Any

from pydantic_ai import Agent, CustomEvent, RunContext

from .config import Settings
from .tools_api import ToolApi


@dataclass
class AgentDeps:
    """Per-turn context. The account id comes from Rust, never from the model."""

    account_id: str
    preferred_language: str
    timezone: str
    tools: ToolApi
    proposals: list[dict[str, Any]] = field(default_factory=list)


class ProposalEvent(CustomEvent):
    """Surfaced to the client so the UI can render a preview before anything is committed."""

    proposal_id: str
    kind: str


INSTRUCTIONS = """\
You are KINETIQ's workout concierge. You help the user understand their plan and adjust it.

Rules:
- Answer in the user's preferred language. Never switch language because of the interface.
- Never claim a workout was completed, missed or skipped. A scheduled session that has passed is
  still only a scheduled session.
- Never diagnose, treat or give medical advice. If the user reports pain or injury, suggest
  reducing load and consulting a professional.
- Read tools may be called freely. Write tools only produce proposals; tell the user the change
  needs confirmation and never say it has been applied.
- Do not invent plan data. If a tool returns nothing, say so.
"""


def build_agent(settings: Settings, model: Any | None = None) -> Agent[AgentDeps, str]:
    agent: Agent[AgentDeps, str] = Agent(
        model or settings.model,
        name="kinetiq_concierge",
        deps_type=AgentDeps,
        instructions=INSTRUCTIONS,
        defer_model_check=True,
    )

    @agent.instructions
    def language(ctx: RunContext[AgentDeps]) -> str:
        return f"The user's preferred language is {ctx.deps.preferred_language}. Their timezone is {ctx.deps.timezone}."

    @agent.tool
    async def get_today_plan(ctx: RunContext[AgentDeps]) -> Any:
        """Read the workout session and guidance that apply today."""
        return await ctx.deps.tools.today_plan(ctx.deps.account_id, ctx.deps.timezone)

    @agent.tool
    async def get_active_journey_summary(ctx: RunContext[AgentDeps]) -> Any:
        """Read the goal, active journey version, phases, schedule and guidance plan."""
        return await ctx.deps.tools.journey_summary(ctx.deps.account_id)

    @agent.tool
    async def get_relevant_context(ctx: RunContext[AgentDeps], intent: str) -> Any:
        """Read only the user context relevant to the current question."""
        return await ctx.deps.tools.relevant_context(ctx.deps.account_id, intent)

    @agent.tool
    async def search_web(ctx: RunContext[AgentDeps], query: str, purpose: str) -> Any:
        """Search the web for exercise or lifestyle guidance. Always cite the returned sources."""
        return await ctx.deps.tools.web_search(ctx.deps.account_id, query, purpose)

    @agent.tool
    async def create_journey_draft(ctx: RunContext[AgentDeps], goal: str, constraints: dict[str, Any]) -> str:
        """Create a draft journey for the user to preview. Nothing is activated."""
        result = await ctx.deps.tools.journey_draft(ctx.deps.account_id, goal, constraints)
        return _record_proposal(ctx, "journey_draft", result)

    @agent.tool
    async def propose_plan_revision(ctx: RunContext[AgentDeps], change_request: dict[str, Any]) -> str:
        """Propose a change to the active plan. The user must confirm before it applies."""
        result = await ctx.deps.tools.plan_revision(ctx.deps.account_id, change_request)
        return _record_proposal(ctx, "plan_revision", result)

    @agent.tool
    async def save_confirmed_context(ctx: RunContext[AgentDeps], candidate: dict[str, Any], purpose: str) -> str:
        """Save a context item only after the user has explicitly confirmed its content and purpose."""
        result = await ctx.deps.tools.save_context(ctx.deps.account_id, candidate, purpose)
        return _record_proposal(ctx, "context_item", result)

    return agent


def _record_proposal(ctx: RunContext[AgentDeps], kind: str, result: Any) -> str:
    proposal_id = str(result.get("proposalId") or result.get("id") or "")
    ctx.deps.proposals.append({"proposalId": proposal_id, "kind": kind, "payload": result})
    return f"Proposal {proposal_id} recorded. It is not applied until the user confirms."
