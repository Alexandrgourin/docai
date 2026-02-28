from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.audit.models import AuditEvent


class AuditService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def log(
        self,
        organization_id: str,
        user_id: str,
        action: str,
        entity_type: str,
        entity_id: str | None = None,
        details: str | None = None,
        changes: dict | None = None,
        ip_address: str | None = None,
    ) -> AuditEvent:
        event = AuditEvent(
            organization_id=organization_id,
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
            changes=changes,
            ip_address=ip_address,
        )
        self.db.add(event)
        await self.db.flush()
        return event
