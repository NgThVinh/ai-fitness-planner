"""HTTP client for the Rust internal tool API.

The Rust API owns authentication, ownership checks and persistence. This client only forwards
the account id it was given and returns whatever Rust validated.
"""

from typing import Any

import httpx

from .config import Settings


class ToolApiError(RuntimeError):
    """The Rust API rejected the call or was unreachable."""


class ToolApi:
    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        self._settings = settings
        self._client = client or httpx.AsyncClient(
            base_url=settings.rust_api_url,
            timeout=settings.request_timeout_seconds,
            headers={"Authorization": f"Bearer {settings.service_token.get_secret_value()}"},
        )

    async def aclose(self) -> None:
        await self._client.aclose()

    async def _request(self, method: str, path: str, **kwargs: Any) -> Any:
        try:
            response = await self._client.request(method, path, **kwargs)
        except httpx.HTTPError as error:
            raise ToolApiError(f"Rust API unreachable: {error}") from error
        if response.status_code >= 400:
            raise ToolApiError(f"Rust API returned {response.status_code}: {response.text[:200]}")
        return response.json()

    async def today_plan(self, account_id: str, timezone: str) -> Any:
        return await self._request(
            "GET", "/internal/tools/today-plan", params={"accountId": account_id, "timezone": timezone}
        )

    async def journey_summary(self, account_id: str) -> Any:
        return await self._request("GET", "/internal/tools/journey-summary", params={"accountId": account_id})

    async def relevant_context(self, account_id: str, intent: str) -> Any:
        return await self._request("GET", "/internal/tools/context", params={"accountId": account_id, "intent": intent})

    async def web_search(self, account_id: str, query: str, purpose: str) -> Any:
        body = {"accountId": account_id, "query": query, "purpose": purpose}
        return await self._request("POST", "/internal/tools/web-search", json=body)

    async def journey_draft(self, account_id: str, goal: str, constraints: dict[str, Any]) -> Any:
        body = {"accountId": account_id, "goal": goal, "constraints": constraints}
        return await self._request("POST", "/internal/tools/journey-draft", json=body)

    async def plan_revision(self, account_id: str, change_request: dict[str, Any]) -> Any:
        body = {"accountId": account_id, "changeRequest": change_request}
        return await self._request("POST", "/internal/tools/plan-revision", json=body)

    async def save_context(self, account_id: str, candidate: dict[str, Any], purpose: str) -> Any:
        body = {"accountId": account_id, "candidate": candidate, "purpose": purpose}
        return await self._request("POST", "/internal/tools/context", json=body)
