from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from app.ai.context import ChatMessage, ChatSession
from app.ai.orchestrator import Orchestrator
from app.ai.streaming import sse_stream
from app.core.database import get_db
from app.core.tenant import TenantContext, get_current_tenant
from app.modules.audit.service import AuditService

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    message: str
    session_id: str | None = None


class ChatResponse(BaseModel):
    response: str
    session_id: str


class SessionResponse(BaseModel):
    id: str
    title: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionUpdate(BaseModel):
    title: str


@router.post("/message", response_model=ChatResponse)
async def send_message(
    data: ChatRequest,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    orchestrator = Orchestrator(
        db=db,
        organization_id=tenant.organization_id,
        user_id=tenant.user_id,
        user_role=tenant.role,
    )
    response = await orchestrator.process_message(
        user_message=data.message,
        session_id=data.session_id,
    )

    # Audit
    audit = AuditService(db)
    await audit.log(
        organization_id=tenant.organization_id,
        user_id=tenant.user_id,
        action="chat_message",
        entity_type="chat",
        details=data.message[:200],
    )

    return ChatResponse(
        response=response,
        session_id=orchestrator.last_session_id or data.session_id or "",
    )


@router.post("/stream")
async def stream_message(
    data: ChatRequest,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    orchestrator = Orchestrator(
        db=db,
        organization_id=tenant.organization_id,
        user_id=tenant.user_id,
        user_role=tenant.role,
    )

    generator = orchestrator.process_message_stream(
        user_message=data.message,
        session_id=data.session_id,
    )

    async def safe_generator():
        try:
            async for chunk in generator:
                yield chunk
        except Exception as e:
            # Yield error as text so sse_stream wraps it properly
            yield f"Ошибка: {e}"

    wrapped = safe_generator()

    # Peek at first chunk to ensure session is created
    first_chunk = None
    async for chunk in wrapped:
        first_chunk = chunk
        break

    session_id = orchestrator.last_session_id or data.session_id or ""

    async def stream_with_first():
        if first_chunk is not None:
            yield first_chunk
        async for chunk in wrapped:
            yield chunk

    return EventSourceResponse(sse_stream(stream_with_first(), session_id=session_id))


@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession)
        .where(
            ChatSession.organization_id == tenant.organization_id,
            ChatSession.user_id == tenant.user_id,
            ChatSession.is_active == True,  # noqa: E712
        )
        .order_by(ChatSession.created_at.desc())
        .limit(50)
    )
    return list(result.scalars().all())


@router.get("/sessions/{session_id}/messages", response_model=list[MessageResponse])
async def get_session_messages(
    session_id: str,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Verify session belongs to user
    session = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.organization_id == tenant.organization_id,
        )
    )
    session = session.scalar_one_or_none()
    if not session:
        return []

    result = await db.execute(
        select(ChatMessage).where(ChatMessage.session_id == session_id).order_by(ChatMessage.created_at.asc())
    )
    return list(result.scalars().all())


@router.patch("/sessions/{session_id}", response_model=SessionResponse)
async def rename_session(
    session_id: str,
    data: SessionUpdate,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.organization_id == tenant.organization_id,
            ChatSession.user_id == tenant.user_id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.title = data.title
    await db.commit()
    await db.refresh(session)
    return session


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: str,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.organization_id == tenant.organization_id,
            ChatSession.user_id == tenant.user_id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.is_active = False
    await db.commit()
