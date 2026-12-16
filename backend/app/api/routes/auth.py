import re
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, get_current_user, require_roles
from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.auth import Organization, User
from app.schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    OrganizationRead,
    OrganizationUpdateRequest,
    RegisterRequest,
    UserRead,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _slugify_org_id(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")[:32]
    suffix = uuid.uuid4().hex[:8]
    return f"{slug or 'org'}-{suffix}"


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email address",
        )

    existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    org = Organization(
        id=_slugify_org_id(payload.organization_name),
        name=payload.organization_name.strip(),
    )
    user = User(
        organization_id=org.id,
        email=email,
        full_name=payload.full_name.strip(),
        role="admin",
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(org)
    db.add(user)
    await db.commit()
    await db.refresh(org)
    await db.refresh(user)

    token = create_access_token(
        subject=str(user.id),
        organization_id=org.id,
        role=user.role,
    )
    return AuthResponse(
        access_token=token,
        user=UserRead.model_validate(user),
        organization=OrganizationRead.model_validate(org),
    )


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    email = payload.email.strip().lower()
    stmt = select(User).where(User.email == email).options(selectinload(User.organization))
    user = (await db.execute(stmt)).scalar_one_or_none()
    if (
        user is None
        or not user.is_active
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token(
        subject=str(user.id),
        organization_id=user.organization_id,
        role=user.role,
    )
    return AuthResponse(
        access_token=token,
        user=UserRead.model_validate(user),
        organization=OrganizationRead.model_validate(user.organization),
    )


@router.get("/me", response_model=AuthResponse)
async def me(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    stmt = select(User).where(User.id == current_user.id).options(selectinload(User.organization))
    user = (await db.execute(stmt)).scalar_one()
    token = create_access_token(
        subject=str(user.id),
        organization_id=user.organization_id,
        role=user.role,
    )
    return AuthResponse(
        access_token=token,
        user=UserRead.model_validate(user),
        organization=OrganizationRead.model_validate(user.organization),
    )


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    payload: ChangePasswordRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    user = (await db.execute(select(User).where(User.id == current_user.id))).scalar_one()
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    user.password_hash = hash_password(payload.new_password)
    await db.commit()


@router.patch("/organization", response_model=OrganizationRead)
async def update_organization(
    payload: OrganizationUpdateRequest,
    current_user: Annotated[CurrentUser, Depends(require_roles("admin", "partner"))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> OrganizationRead:
    org = (
        await db.execute(
            select(Organization).where(Organization.id == current_user.organization_id)
        )
    ).scalar_one()
    org.name = payload.name.strip()
    await db.commit()
    await db.refresh(org)
    return OrganizationRead.model_validate(org)
