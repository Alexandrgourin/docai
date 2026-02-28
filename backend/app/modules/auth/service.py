from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import AlreadyExistsError, NotFoundError
from app.core.security import (
    InvalidTokenError,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.modules.auth.models import Organization, User, UserRole
from app.modules.auth.schemas import LoginRequest, RegisterRequest, TokenResponse


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def register(self, data: RegisterRequest) -> tuple[User, TokenResponse]:
        # Check if user exists
        existing = await self.db.execute(select(User).where(User.email == data.email))
        if existing.scalar_one_or_none():
            raise AlreadyExistsError("User", data.email)

        # Create organization
        org = Organization(name=data.organization_name)
        self.db.add(org)
        await self.db.flush()

        # Create admin user
        user = User(
            organization_id=org.id,
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
            role=UserRole.ADMIN.value,
        )
        self.db.add(user)
        await self.db.flush()

        tokens = self._create_tokens(user)
        return user, tokens

    async def login(self, data: LoginRequest) -> tuple[User, TokenResponse]:
        user = await self.db.execute(select(User).where(User.email == data.email))
        user = user.scalar_one_or_none()

        if not user or not verify_password(data.password, user.hashed_password):
            raise NotFoundError("User", "Invalid credentials")

        if not user.is_active:
            raise NotFoundError("User", "Account is deactivated")

        user.last_login_at = datetime.now(UTC)
        tokens = self._create_tokens(user)
        return user, tokens

    async def refresh(self, refresh_token: str) -> TokenResponse:
        try:
            payload = decode_token(refresh_token)
        except InvalidTokenError:
            raise NotFoundError("Token", "Invalid refresh token")

        if payload.get("type") != "refresh":
            raise NotFoundError("Token", "Invalid token type")

        user = await self.db.get(User, payload["sub"])
        if not user or not user.is_active:
            raise NotFoundError("User", payload["sub"])

        return self._create_tokens(user)

    async def get_user(self, user_id: str) -> User:
        result = await self.db.execute(
            select(User).where(User.id == user_id).options(selectinload(User.organization))
        )
        user = result.scalar_one_or_none()
        if not user:
            raise NotFoundError("User", user_id)
        return user

    def _create_tokens(self, user: User) -> TokenResponse:
        access_token = create_access_token(
            user_id=user.id,
            organization_id=user.organization_id,
            role=user.role,
        )
        refresh_token = create_refresh_token(
            user_id=user.id,
            organization_id=user.organization_id,
        )
        return TokenResponse(access_token=access_token, refresh_token=refresh_token)
