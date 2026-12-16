"""FastAPI surface: one internal chat endpoint that streams SSE.

The Rust API is the only caller. It has already authenticated the user and resolved the account
id, so this service trusts the request body and the shared service token.
"""

import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic_ai import (
    AgentRunResultEvent,
    FunctionToolCallEvent,
    FunctionToolResultEvent,
    PartDeltaEvent,
    PartStartEvent,
)
from pydantic_ai.messages import ModelMessagesTypeAdapter, TextPart, TextPartDelta

from .agent import AgentDeps, ProposalEvent, build_agent
from .config import Settings, get_settings
from .contract import ChatRequest, DonePayload, ErrorPayload, Usage
from .tools_api import ToolApi, ToolApiError


def create_app(settings: Settings | None = None, tools: ToolApi | None = None, model: Any | None = None) -> FastAPI:
    settings = settings or get_settings()
    agent = build_agent(settings, model)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.tools = tools or ToolApi(settings)
        yield
        if tools is None:
            await app.state.tools.aclose()

    app = FastAPI(title="KINETIQ Agent", version="0.1.0", lifespan=lifespan)
    app.state.agent = agent
    app.state.settings = settings
    # Set eagerly so the app works without running the lifespan (tests, ASGI mounts).
    app.state.tools = tools or ToolApi(settings)

    def require_service_token(authorization: str | None = Header(default=None)) -> None:
        expected = settings.service_token.get_secret_value()
        if expected and authorization != f"Bearer {expected}":
            raise HTTPException(status_code=401, detail="UNAUTHORIZED")

    @app.get("/health/live")
    async def live() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/internal/chat", dependencies=[Depends(require_service_token)])
    async def chat(request: ChatRequest) -> StreamingResponse:
        if request.contract_version != settings.contract_version:
            raise HTTPException(status_code=400, detail="UNSUPPORTED_CONTRACT")
        deps = AgentDeps(
            account_id=request.account_id,
            preferred_language=request.preferred_language,
            timezone=request.timezone,
            tools=app.state.tools,
        )
        return StreamingResponse(
            _stream(app.state.agent, request, deps),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-store"},
        )

    return app


async def _stream(agent: Any, request: ChatRequest, deps: AgentDeps) -> AsyncIterator[str]:
    """Translate Pydantic AI events into the contract's SSE events."""
    prompt = request.messages[-1].content
    history = _history(request)
    try:
        async with agent.run_stream_events(prompt, deps=deps, message_history=history) as events:
            async for event in events:
                if isinstance(event, PartStartEvent) and isinstance(event.part, TextPart):
                    if event.part.content:
                        yield _sse("text_delta", {"text": event.part.content})
                elif isinstance(event, PartDeltaEvent) and isinstance(event.delta, TextPartDelta):
                    if event.delta.content_delta:
                        yield _sse("text_delta", {"text": event.delta.content_delta})
                elif isinstance(event, FunctionToolCallEvent):
                    yield _sse("tool_call", {"toolName": event.part.tool_name, "toolCallId": event.part.tool_call_id})
                elif isinstance(event, FunctionToolResultEvent):
                    yield _sse(
                        "tool_result",
                        {
                            "toolName": event.part.tool_name,
                            "toolCallId": event.tool_call_id,
                            "ok": event.part.outcome == "success",
                        },
                    )
                elif isinstance(event, ProposalEvent):
                    yield _sse("proposal", {"proposalId": event.proposal_id, "kind": event.kind})
                elif isinstance(event, AgentRunResultEvent):
                    result = event.result
                    usage = result.usage
                    done = DonePayload(
                        conversation_id=result.conversation_id or request.conversation_id,
                        run_id=result.run_id,
                        usage=Usage(
                            input_tokens=usage.input_tokens or 0,
                            output_tokens=usage.output_tokens or 0,
                            requests=usage.requests or 0,
                            tool_calls=usage.tool_calls or 0,
                        ),
                    )
                    yield _sse("done", done.model_dump(by_alias=True))
    except ToolApiError as error:
        yield _sse("error", ErrorPayload(code="TOOL_UNAVAILABLE", message=str(error)).model_dump(by_alias=True))
    except Exception as error:  # noqa: BLE001 - the client must always receive a terminal event
        yield _sse("error", ErrorPayload(code="AGENT_FAILED", message=str(error)[:300]).model_dump(by_alias=True))


def _history(request: ChatRequest) -> list[Any] | None:
    """Earlier turns arrive as plain text; only the last message is the new prompt."""
    earlier = request.messages[:-1]
    if not earlier:
        return None
    from pydantic_ai.messages import ModelRequest, ModelResponse, UserPromptPart
    from pydantic_ai.messages import TextPart as TP

    messages: list[Any] = []
    for message in earlier:
        if message.role == "user":
            messages.append(ModelRequest(parts=[UserPromptPart(content=message.content)]))
        else:
            messages.append(ModelResponse(parts=[TP(content=message.content)]))
    return ModelMessagesTypeAdapter.validate_python(messages)


def _sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


app = create_app()
