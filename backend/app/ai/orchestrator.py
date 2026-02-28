import json

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.agents.document_agent import DocumentAgent
from app.ai.agents.search_agent import SearchAgent
from app.ai.context import ConversationMemory
from app.ai.llm_provider import get_llm
from app.ai.prompts.system import SUPERVISOR_SYSTEM_PROMPT
from app.core.config import settings

logger = structlog.get_logger()


class Orchestrator:
    """Supervisor agent that routes user requests to appropriate sub-agents."""

    def __init__(
        self,
        db: AsyncSession,
        organization_id: str,
        user_id: str,
        user_role: str = "employee",
        user_department: str | None = None,
        organization_name: str | None = None,
    ):
        self.db = db
        self.organization_id = organization_id
        self.user_id = user_id
        self.llm = get_llm()

        # Initialize sub-agents
        self.document_agent = DocumentAgent(self.llm, db, organization_id, user_id)
        self.search_agent = SearchAgent(self.llm, db, organization_id, user_id)

        # Collect all tools from sub-agents
        self.tools = self.document_agent.get_tools() + self.search_agent.get_tools()

        # Tool name → agent mapping
        self.tool_agents = {}
        for tool in self.document_agent.get_tools():
            self.tool_agents[tool["function"]["name"]] = self.document_agent
        for tool in self.search_agent.get_tools():
            self.tool_agents[tool["function"]["name"]] = self.search_agent

        self.last_session_id: str | None = None
        self.system_prompt = SUPERVISOR_SYSTEM_PROMPT.format(
            role=user_role,
            department=user_department or "не указан",
            organization=organization_name or "не указана",
        )

    def _is_llm_configured(self) -> bool:
        key = settings.llm_api_key
        return bool(key and key != "your-api-key-here")

    async def process_message(
        self,
        user_message: str,
        session_id: str | None = None,
    ) -> str:
        """Process a user message and return the AI response."""
        memory = ConversationMemory(self.db, session_id or "")

        # Get or create session
        session = await memory.get_or_create_session(self.organization_id, self.user_id, session_id)
        self.last_session_id = session.id

        # Get conversation history
        history = await memory.get_messages(limit=20)

        # Save user message
        await memory.add_message("user", user_message)

        if not self._is_llm_configured():
            msg = (
                "AI-ассистент не настроен. Для работы чата укажите API-ключ LLM-провайдера "
                "в переменной `LLM_API_KEY` файла `.env` и перезапустите сервер.\n\n"
                f"Текущий провайдер: `{settings.llm_provider}`, модель: `{settings.llm_model}`"
            )
            await memory.add_message("assistant", msg)
            await self.db.commit()
            return msg

        # Build messages for LLM
        messages = [{"role": "system", "content": self.system_prompt}]
        messages.extend(history)
        messages.append({"role": "user", "content": user_message})

        # LLM call with tools
        max_iterations = 5
        for _ in range(max_iterations):
            response = await self.llm.complete(messages=messages, tools=self.tools)
            choice = response["choices"][0]
            message = choice["message"]

            # Check for tool calls
            tool_calls = message.get("tool_calls")
            if not tool_calls:
                # No tool calls — return the text response
                assistant_content = message.get("content", "")
                await memory.add_message("assistant", assistant_content)
                return assistant_content

            # Process tool calls
            messages.append(message)

            for tool_call in tool_calls:
                func_name = tool_call["function"]["name"]
                func_args = json.loads(tool_call["function"]["arguments"])

                logger.info("tool_call", tool=func_name, args=func_args)

                agent = self.tool_agents.get(func_name)
                if agent:
                    result = await agent.execute_tool(func_name, func_args)
                else:
                    result = json.dumps({"error": f"Unknown tool: {func_name}"})

                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tool_call["id"],
                        "content": result,
                    }
                )

        # Fallback if max iterations reached
        final_content = "Извините, не удалось обработать запрос. Попробуйте переформулировать."
        await memory.add_message("assistant", final_content)
        return final_content

    async def process_message_stream(
        self,
        user_message: str,
        session_id: str | None = None,
    ):
        """Process message with streaming response."""
        memory = ConversationMemory(self.db, session_id or "")
        session = await memory.get_or_create_session(self.organization_id, self.user_id, session_id)
        self.last_session_id = session.id
        history = await memory.get_messages(limit=20)
        await memory.add_message("user", user_message)

        if not self._is_llm_configured():
            msg = (
                "AI-ассистент не настроен. Для работы чата укажите API-ключ LLM-провайдера "
                "в переменной `LLM_API_KEY` файла `.env` и перезапустите сервер.\n\n"
                f"Текущий провайдер: `{settings.llm_provider}`, модель: `{settings.llm_model}`"
            )
            await memory.add_message("assistant", msg)
            await self.db.commit()
            yield msg
            return

        messages = [{"role": "system", "content": self.system_prompt}]
        messages.extend(history)
        messages.append({"role": "user", "content": user_message})

        # First, do a non-streaming call to handle tool calls
        response = await self.llm.complete(messages=messages, tools=self.tools)
        choice = response["choices"][0]
        message = choice["message"]
        tool_calls = message.get("tool_calls")

        if tool_calls:
            # Process tools first
            messages.append(message)
            for tool_call in tool_calls:
                func_name = tool_call["function"]["name"]
                func_args = json.loads(tool_call["function"]["arguments"])

                agent = self.tool_agents.get(func_name)
                if agent:
                    result = await agent.execute_tool(func_name, func_args)
                else:
                    result = json.dumps({"error": f"Unknown tool: {func_name}"})

                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tool_call["id"],
                        "content": result,
                    }
                )

        # Stream final response (pass tools so API accepts tool messages in history)
        full_response = ""
        async for chunk in self.llm.stream(messages=messages, tools=self.tools if tool_calls else None):
            full_response += chunk
            yield chunk

        await memory.add_message("assistant", full_response)
