from abc import ABC, abstractmethod

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.llm_provider import LLMProvider


class BaseAgent(ABC):
    """Base class for all DocAI agents."""

    name: str = "base"
    description: str = "Base agent"

    def __init__(self, llm: LLMProvider, db: AsyncSession, organization_id: str, user_id: str):
        self.llm = llm
        self.db = db
        self.organization_id = organization_id
        self.user_id = user_id

    @abstractmethod
    def get_tools(self) -> list[dict]:
        """Return list of tool definitions for the LLM."""
        ...

    @abstractmethod
    async def execute_tool(self, tool_name: str, arguments: dict) -> str:
        """Execute a tool call and return the result as a string."""
        ...

    def get_system_prompt(self) -> str:
        return f"""You are {self.name}, a specialized AI agent in the DocAI ECM system.
{self.description}

Always respond in Russian. Be concise and helpful.
When presenting document lists, format them clearly.
When performing actions, confirm what was done."""
