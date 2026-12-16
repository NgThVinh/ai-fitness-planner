"""Run the service: `uv run uvicorn kinetiq_agent.main:app --port 8090`."""

import uvicorn

from .config import get_settings


def main() -> None:
    settings = get_settings()
    uvicorn.run("kinetiq_agent.main:app", host="127.0.0.1", port=8090, log_level="info", reload=False)
    _ = settings


if __name__ == "__main__":
    main()
