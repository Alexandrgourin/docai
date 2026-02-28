import json

from sqlalchemy import or_, select

from app.ai.agents.base import BaseAgent
from app.modules.documents.models import Document


class SearchAgent(BaseAgent):
    name = "SearchAgent"
    description = "Searches documents using fulltext and filters."

    def get_tools(self) -> list[dict]:
        return [
            {
                "type": "function",
                "function": {
                    "name": "search_documents",
                    "description": "Search documents by text query and optional filters",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "query": {"type": "string", "description": "Search query text"},
                            "doc_type": {"type": "string", "description": "Filter by document type"},
                            "status": {"type": "string", "description": "Filter by status"},
                            "counterparty": {"type": "string", "description": "Filter by counterparty name"},
                            "limit": {"type": "integer", "description": "Max results", "default": 10},
                        },
                        "required": ["query"],
                    },
                },
            },
        ]

    async def execute_tool(self, tool_name: str, arguments: dict) -> str:
        if tool_name != "search_documents":
            return json.dumps({"error": f"Unknown tool: {tool_name}"})

        query_text = arguments.get("query", "")
        limit = arguments.get("limit", 10)

        stmt = select(Document).where(
            Document.organization_id == self.organization_id,
            Document.is_deleted == False,  # noqa: E712
        )

        # Text search (simple ILIKE for MVP, Elasticsearch in Phase 2)
        if query_text:
            pattern = f"%{query_text}%"
            stmt = stmt.where(
                or_(
                    Document.title.ilike(pattern),
                    Document.description.ilike(pattern),
                    Document.counterparty.ilike(pattern),
                    Document.doc_number.ilike(pattern),
                )
            )

        if arguments.get("doc_type"):
            stmt = stmt.where(Document.doc_type == arguments["doc_type"])
        if arguments.get("status"):
            stmt = stmt.where(Document.status == arguments["status"])
        if arguments.get("counterparty"):
            stmt = stmt.where(Document.counterparty.ilike(f"%{arguments['counterparty']}%"))

        stmt = stmt.order_by(Document.created_at.desc()).limit(limit)
        result = await self.db.execute(stmt)
        docs = result.scalars().all()

        return json.dumps(
            {
                "total": len(docs),
                "documents": [
                    {
                        "id": d.id,
                        "title": d.title,
                        "doc_type": d.doc_type,
                        "status": d.status,
                        "counterparty": d.counterparty,
                        "amount": float(d.amount) if d.amount else None,
                        "created_at": d.created_at.isoformat(),
                    }
                    for d in docs
                ],
            }
        )
