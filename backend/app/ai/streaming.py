import json
from collections.abc import AsyncGenerator

from sse_starlette.sse import ServerSentEvent


async def sse_stream(
    generator: AsyncGenerator[str, None],
    session_id: str | None = None,
) -> AsyncGenerator[ServerSentEvent, None]:
    """Wrap a text generator as SSE events."""
    try:
        async for chunk in generator:
            yield ServerSentEvent(
                data=json.dumps({"content": chunk}),
                event="message",
            )
        done_data: dict = {"content": ""}
        if session_id:
            done_data["session_id"] = session_id
        yield ServerSentEvent(
            data=json.dumps(done_data),
            event="done",
        )
    except Exception as e:
        yield ServerSentEvent(
            data=json.dumps({"content": str(e)}),
            event="error",
        )
