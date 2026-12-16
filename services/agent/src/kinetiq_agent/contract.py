"""Wire types for the internal contract between the Rust API and this service.

Field names are camelCase on the wire and match `docs/agent_service_architecture.md`.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class WireModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class ChatMessage(WireModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(WireModel):
    """What the Rust API sends for one conversation turn."""

    contract_version: int = 1
    account_id: str
    conversation_id: str
    preferred_language: Literal["vi", "en"] = "vi"
    timezone: str = "Asia/Ho_Chi_Minh"
    messages: list[ChatMessage] = Field(min_length=1)


class Usage(WireModel):
    input_tokens: int = 0
    output_tokens: int = 0
    requests: int = 0
    tool_calls: int = 0


class DonePayload(WireModel):
    conversation_id: str
    run_id: str
    usage: Usage


class ErrorPayload(WireModel):
    code: str
    message: str


class Proposal(WireModel):
    """A candidate change. Rust validates and commits it; this service never writes domain data."""

    proposal_id: str
    kind: Literal["journey_draft", "plan_revision", "context_item"]
    payload: dict[str, object]
