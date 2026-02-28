import uuid
from datetime import datetime

from sqlalchemy import JSON as JSONB  # noqa: N811
from sqlalchemy import DateTime, Integer, String, Text, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, TimestampMixin


class ChatSession(Base, TimestampMixin):
    __tablename__ = "chat_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    organization_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    context: Mapped[dict | None] = mapped_column(JSONB, default=dict)
    agent_state: Mapped[dict | None] = mapped_column(JSONB, default=dict)
    is_active: Mapped[bool] = mapped_column(default=True)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False)  # user, assistant, system, tool
    content: Mapped[str] = mapped_column(Text, nullable=False)
    intent: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tool_calls: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    suggestions: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    tokens_used: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class ConversationMemory:
    """Manages conversation history for a chat session."""

    def __init__(self, db: AsyncSession, session_id: str):
        self.db = db
        self.session_id = session_id

    async def get_messages(self, limit: int = 50) -> list[dict]:
        result = await self.db.execute(
            select(ChatMessage)
            .where(ChatMessage.session_id == self.session_id)
            .order_by(ChatMessage.created_at.asc())
            .limit(limit)
        )
        messages = result.scalars().all()
        return [{"role": m.role, "content": m.content} for m in messages]

    async def add_message(
        self,
        role: str,
        content: str,
        intent: str | None = None,
        tool_calls: dict | None = None,
        suggestions: list | None = None,
        tokens_used: int | None = None,
    ) -> ChatMessage:
        msg = ChatMessage(
            session_id=self.session_id,
            role=role,
            content=content,
            intent=intent,
            tool_calls=tool_calls,
            suggestions=suggestions,
            tokens_used=tokens_used,
        )
        self.db.add(msg)
        await self.db.flush()
        return msg

    async def get_or_create_session(
        self, organization_id: str, user_id: str, session_id: str | None = None
    ) -> ChatSession:
        if session_id:
            result = await self.db.execute(
                select(ChatSession).where(
                    ChatSession.id == session_id,
                    ChatSession.organization_id == organization_id,
                )
            )
            session = result.scalar_one_or_none()
            if session:
                return session

        session = ChatSession(
            organization_id=organization_id,
            user_id=user_id,
            title="New Chat",
        )
        self.db.add(session)
        await self.db.flush()
        self.session_id = session.id
        return session
