from fastapi import APIRouter, Depends, UploadFile
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.tenant import TenantContext, get_current_tenant
from app.modules.documents.schemas import (
    DocumentCreate,
    DocumentListResponse,
    DocumentResponse,
    DocumentUpdate,
)
from app.modules.documents.service import DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])


def _get_service(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
) -> DocumentService:
    return DocumentService(db, tenant.organization_id)


@router.post("", response_model=DocumentResponse, status_code=201)
async def create_document(
    data: DocumentCreate,
    tenant: TenantContext = Depends(get_current_tenant),
    service: DocumentService = Depends(_get_service),
):
    doc = await service.create(data, tenant.user_id)
    return doc


@router.get("", response_model=DocumentListResponse)
async def list_documents(
    page: int = 1,
    page_size: int = 20,
    doc_type: str | None = None,
    status: str | None = None,
    service: DocumentService = Depends(_get_service),
):
    items, total = await service.list(page, page_size, doc_type, status)
    return DocumentListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/{doc_id}", response_model=DocumentResponse)
async def get_document(
    doc_id: str,
    service: DocumentService = Depends(_get_service),
):
    return await service.get(doc_id)


@router.patch("/{doc_id}", response_model=DocumentResponse)
async def update_document(
    doc_id: str,
    data: DocumentUpdate,
    service: DocumentService = Depends(_get_service),
):
    return await service.update(doc_id, data)


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: str,
    service: DocumentService = Depends(_get_service),
):
    await service.delete(doc_id)


@router.post("/{doc_id}/upload", status_code=201)
async def upload_file(
    doc_id: str,
    file: UploadFile,
    tenant: TenantContext = Depends(get_current_tenant),
    service: DocumentService = Depends(_get_service),
):
    content = await file.read()
    version = await service.upload_file(doc_id, content, file.filename or "unnamed", tenant.user_id)
    return {"id": version.id, "version_number": version.version_number, "file_name": version.file_name}


@router.get("/{doc_id}/download")
async def download_file(
    doc_id: str,
    version_id: str | None = None,
    service: DocumentService = Depends(_get_service),
):
    content, file_name, mime_type = await service.download_file(doc_id, version_id)
    return Response(
        content=content,
        media_type=mime_type,
        headers={"Content-Disposition": f'attachment; filename="{file_name}"'},
    )
