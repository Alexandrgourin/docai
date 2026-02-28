import mimetypes

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundError
from app.modules.documents.models import Document, DocumentVersion
from app.modules.documents.schemas import DocumentCreate, DocumentUpdate
from app.modules.storage.service import StorageService


class DocumentService:
    def __init__(self, db: AsyncSession, organization_id: str):
        self.db = db
        self.organization_id = organization_id
        self.storage = StorageService()

    async def create(self, data: DocumentCreate, user_id: str) -> Document:
        doc = Document(
            organization_id=self.organization_id,
            created_by=user_id,
            title=data.title,
            doc_type=data.doc_type,
            description=data.description,
            counterparty=data.counterparty,
            amount=data.amount,
            currency=data.currency,
            doc_number=data.doc_number,
        )
        self.db.add(doc)
        await self.db.flush()
        return doc

    async def get(self, doc_id: str) -> Document:
        result = await self.db.execute(
            select(Document)
            .options(selectinload(Document.versions))
            .where(
                Document.id == doc_id,
                Document.organization_id == self.organization_id,
                Document.is_deleted == False,  # noqa: E712
            )
        )
        doc = result.scalar_one_or_none()
        if not doc:
            raise NotFoundError("Document", doc_id)
        return doc

    async def list(self, page: int = 1, page_size: int = 20, doc_type: str | None = None, status: str | None = None):
        query = select(Document).where(
            Document.organization_id == self.organization_id,
            Document.is_deleted == False,  # noqa: E712
        )

        if doc_type:
            query = query.where(Document.doc_type == doc_type)
        if status:
            query = query.where(Document.status == status)

        # Count
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar() or 0

        # Paginate
        query = (
            query.options(selectinload(Document.versions))
            .order_by(Document.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        items = list(result.scalars().all())

        return items, total

    async def update(self, doc_id: str, data: DocumentUpdate) -> Document:
        doc = await self.get(doc_id)
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(doc, field, value)
        await self.db.flush()
        return doc

    async def delete(self, doc_id: str) -> None:
        doc = await self.get(doc_id)
        doc.is_deleted = True
        await self.db.flush()

    async def upload_file(self, doc_id: str, file_content: bytes, file_name: str, user_id: str) -> DocumentVersion:
        doc = await self.get(doc_id)

        # Determine next version
        latest_version = 0
        if doc.versions:
            latest_version = max(v.version_number for v in doc.versions)

        file_path, sha256 = self.storage.upload_file(file_content, file_name, self.organization_id)
        mime_type = mimetypes.guess_type(file_name)[0] or "application/octet-stream"

        version = DocumentVersion(
            document_id=doc_id,
            version_number=latest_version + 1,
            file_name=file_name,
            file_path=file_path,
            file_size=len(file_content),
            mime_type=mime_type,
            sha256=sha256,
            uploaded_by=user_id,
        )
        self.db.add(version)
        await self.db.flush()
        return version

    async def download_file(self, doc_id: str, version_id: str | None = None) -> tuple[bytes, str, str]:
        doc = await self.get(doc_id)

        if version_id:
            version = next((v for v in doc.versions if v.id == version_id), None)
        else:
            version = doc.versions[0] if doc.versions else None

        if not version:
            raise NotFoundError("DocumentVersion", version_id or "latest")

        content = self.storage.download_file(version.file_path)
        return content, version.file_name, version.mime_type
