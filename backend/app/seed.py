"""Seed demo data for development."""

import asyncio

from sqlalchemy import text

from app.core.database import Base, async_session_factory, engine
from app.core.security import hash_password
from app.modules.auth.models import Organization, User, UserRole
from app.modules.documents.models import Document, DocumentStatus, DocumentType

# Import all models so Base.metadata.create_all creates all tables
import app.ai.context  # noqa: F401 – ChatSession, ChatMessage
import app.modules.audit.models  # noqa: F401 – AuditEvent


async def seed():
    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Enable pgvector extension
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))

    async with async_session_factory() as db:
        # Check if already seeded
        from sqlalchemy import select

        existing = await db.execute(select(Organization).limit(1))
        if existing.scalar_one_or_none():
            print("Database already seeded.")
            return

        # Create demo organization
        org = Organization(
            id="org-demo-001",
            name='ООО "Ромашка"',
            inn="7707083893",
            kpp="770701001",
            plan="professional",
        )
        db.add(org)
        await db.flush()

        # Create demo users
        admin = User(
            id="user-admin-001",
            organization_id=org.id,
            email="admin@romashka.ru",
            hashed_password=hash_password("password123"),
            full_name="Петров Алексей Сергеевич",
            role=UserRole.ADMIN.value,
            department="Руководство",
            position="Генеральный директор",
        )
        manager = User(
            id="user-manager-001",
            organization_id=org.id,
            email="manager@romashka.ru",
            hashed_password=hash_password("password123"),
            full_name="Иванова Мария Петровна",
            role=UserRole.MANAGER.value,
            department="Закупки",
            position="Менеджер по закупкам",
        )
        accountant = User(
            id="user-acc-001",
            organization_id=org.id,
            email="buh@romashka.ru",
            hashed_password=hash_password("password123"),
            full_name="Сидорова Елена Ивановна",
            role=UserRole.ACCOUNTANT.value,
            department="Бухгалтерия",
            position="Главный бухгалтер",
        )
        db.add_all([admin, manager, accountant])
        await db.flush()

        # Create demo documents
        docs = [
            Document(
                organization_id=org.id,
                created_by=admin.id,
                title='Договор поставки №12-2024 с ООО "Василёк"',
                doc_type=DocumentType.CONTRACT.value,
                status=DocumentStatus.ACTIVE.value,
                counterparty='ООО "Василёк"',
                amount=1_500_000.00,
                doc_number="12-2024",
                ai_summary="Договор поставки канцелярских товаров на 2024 год.",
            ),
            Document(
                organization_id=org.id,
                created_by=manager.id,
                title='Счёт №45 от ООО "Василёк"',
                doc_type=DocumentType.INVOICE.value,
                status=DocumentStatus.DRAFT.value,
                counterparty='ООО "Василёк"',
                amount=45_000.00,
                doc_number="45",
                ai_summary="Счёт за поставку бумаги A4, картриджей и папок.",
            ),
            Document(
                organization_id=org.id,
                created_by=manager.id,
                title='Счёт №46 от ООО "Василёк"',
                doc_type=DocumentType.INVOICE.value,
                status=DocumentStatus.ON_APPROVAL.value,
                counterparty='ООО "Василёк"',
                amount=78_500.00,
                doc_number="46",
                ai_summary="Счёт за поставку офисной мебели.",
            ),
            Document(
                organization_id=org.id,
                created_by=accountant.id,
                title="Акт выполненных работ №7 с ИП Козлов",
                doc_type=DocumentType.ACT.value,
                status=DocumentStatus.SIGNED.value,
                counterparty="ИП Козлов А.В.",
                amount=120_000.00,
                doc_number="7",
                ai_summary="Акт за ремонтные работы в офисе.",
            ),
            Document(
                organization_id=org.id,
                created_by=admin.id,
                title="Приказ №15 о командировке",
                doc_type=DocumentType.ORDER.value,
                status=DocumentStatus.APPROVED.value,
                doc_number="15",
                ai_summary="Приказ о направлении Ивановой М.П. в командировку в Санкт-Петербург.",
            ),
            Document(
                organization_id=org.id,
                created_by=manager.id,
                title='Договор аренды с ООО "Офис-Плаза"',
                doc_type=DocumentType.CONTRACT.value,
                status=DocumentStatus.ACTIVE.value,
                counterparty='ООО "Офис-Плаза"',
                amount=350_000.00,
                doc_number="А-2024-01",
                ai_summary="Договор аренды офисного помещения на 2024-2025 гг.",
            ),
        ]
        db.add_all(docs)

        await db.commit()
        print("Demo data seeded successfully!")
        print(f"  Organization: {org.name}")
        print("  Users: admin@romashka.ru / manager@romashka.ru / buh@romashka.ru")
        print("  Password: password123")
        print(f"  Documents: {len(docs)}")


if __name__ == "__main__":
    asyncio.run(seed())
