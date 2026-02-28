import json

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.agents.base import BaseAgent
from app.ai.llm_provider import LLMProvider
from app.modules.documents.schemas import DocumentCreate, DocumentUpdate
from app.modules.documents.service import DocumentService


class DocumentAgent(BaseAgent):
    name = "DocumentAgent"
    description = "Manages documents: create, read, update, delete, upload, classify."

    def __init__(self, llm: LLMProvider, db: AsyncSession, organization_id: str, user_id: str):
        super().__init__(llm, db, organization_id, user_id)
        self.doc_service = DocumentService(db, organization_id)

    def get_tools(self) -> list[dict]:
        return [
            {
                "type": "function",
                "function": {
                    "name": "create_document",
                    "description": "Create a new document in the system",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "title": {"type": "string", "description": "Document title"},
                            "doc_type": {
                                "type": "string",
                                "enum": ["contract", "invoice", "act", "letter", "order", "memo", "report", "other"],
                                "description": "Document type",
                            },
                            "description": {"type": "string", "description": "Document description"},
                            "counterparty": {"type": "string", "description": "Counterparty name"},
                            "amount": {"type": "number", "description": "Amount"},
                            "doc_number": {"type": "string", "description": "Document number"},
                        },
                        "required": ["title"],
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "get_document",
                    "description": "Get document details by ID",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "document_id": {"type": "string", "description": "Document ID"},
                        },
                        "required": ["document_id"],
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "list_documents",
                    "description": "List documents with optional filters",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "page": {"type": "integer", "description": "Page number", "default": 1},
                            "page_size": {"type": "integer", "description": "Items per page", "default": 10},
                            "doc_type": {"type": "string", "description": "Filter by document type"},
                            "status": {"type": "string", "description": "Filter by status"},
                        },
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "update_document",
                    "description": "Update document fields",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "document_id": {"type": "string", "description": "Document ID"},
                            "title": {"type": "string"},
                            "status": {"type": "string"},
                            "doc_type": {"type": "string"},
                            "description": {"type": "string"},
                            "counterparty": {"type": "string"},
                        },
                        "required": ["document_id"],
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "delete_document",
                    "description": "Delete a document (soft delete)",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "document_id": {"type": "string", "description": "Document ID"},
                        },
                        "required": ["document_id"],
                    },
                },
            },
        ]

    async def execute_tool(self, tool_name: str, arguments: dict) -> str:
        match tool_name:
            case "create_document":
                doc = await self.doc_service.create(DocumentCreate(**arguments), self.user_id)
                return json.dumps({"id": doc.id, "title": doc.title, "status": doc.status})

            case "get_document":
                doc = await self.doc_service.get(arguments["document_id"])
                return json.dumps(
                    {
                        "id": doc.id,
                        "title": doc.title,
                        "doc_type": doc.doc_type,
                        "status": doc.status,
                        "counterparty": doc.counterparty,
                        "amount": float(doc.amount) if doc.amount else None,
                        "description": doc.description,
                        "versions": len(doc.versions),
                    }
                )

            case "list_documents":
                items, total = await self.doc_service.list(
                    page=arguments.get("page", 1),
                    page_size=arguments.get("page_size", 10),
                    doc_type=arguments.get("doc_type"),
                    status=arguments.get("status"),
                )
                return json.dumps(
                    {
                        "total": total,
                        "documents": [
                            {
                                "id": d.id,
                                "title": d.title,
                                "doc_type": d.doc_type,
                                "status": d.status,
                                "counterparty": d.counterparty,
                                "created_at": d.created_at.isoformat(),
                            }
                            for d in items
                        ],
                    }
                )

            case "update_document":
                doc_id = arguments.pop("document_id")
                doc = await self.doc_service.update(doc_id, DocumentUpdate(**arguments))
                return json.dumps({"id": doc.id, "title": doc.title, "status": doc.status, "updated": True})

            case "delete_document":
                await self.doc_service.delete(arguments["document_id"])
                return json.dumps({"deleted": True})

            case _:
                return json.dumps({"error": f"Unknown tool: {tool_name}"})
