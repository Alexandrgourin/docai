from datetime import datetime

from pydantic import BaseModel, Field


class DocumentCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    doc_type: str = "other"
    description: str | None = None
    counterparty: str | None = None
    amount: float | None = None
    currency: str = "RUB"
    doc_number: str | None = None


class DocumentUpdate(BaseModel):
    title: str | None = None
    doc_type: str | None = None
    status: str | None = None
    description: str | None = None
    counterparty: str | None = None
    amount: float | None = None
    currency: str | None = None
    doc_number: str | None = None


class DocumentVersionResponse(BaseModel):
    id: str
    version_number: int
    file_name: str
    file_size: int
    mime_type: str
    uploaded_by: str
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentResponse(BaseModel):
    id: str
    title: str
    doc_type: str
    status: str
    description: str | None = None
    counterparty: str | None = None
    amount: float | None = None
    currency: str
    doc_number: str | None = None
    ai_summary: str | None = None
    ai_classification: str | None = None
    organization_id: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    versions: list[DocumentVersionResponse] = []

    model_config = {"from_attributes": True}


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int
