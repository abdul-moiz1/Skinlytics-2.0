from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_super_admin, get_current_user, get_db
from app.core.security import create_access_token, hash_password, needs_rehash, verify_password
from app.models import User
from app.schemas.auth import AuthResponse, LoginIn, MessageOut, RegisterIn, UserOut


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, db: Session = Depends(get_db)) -> AuthResponse:
    username = payload.username.strip()
    email = payload.email.strip().lower()

    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered.",
        )
    if db.scalar(select(User).where(User.username == username)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username already taken.",
        )

    user = User(
        username=username,
        email=email,
        password_hash=hash_password(payload.password),
        is_admin=False,
        is_super_admin=False,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id)
    return AuthResponse(user=UserOut.model_validate(user), access_token=token)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginIn, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated.",
        )

    # Transparently upgrade legacy werkzeug hashes to bcrypt on successful login
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        db.commit()

    token = create_access_token(subject=user.id)
    return AuthResponse(user=UserOut.model_validate(user), access_token=token)


@router.post("/logout", response_model=MessageOut)
def logout(_user: User = Depends(get_current_user)) -> MessageOut:
    # Stateless JWT: client drops the token. This endpoint exists for API parity.
    return MessageOut(message="Logged out successfully.")


@router.get("/me", response_model=dict)
def me(user: User = Depends(get_current_user)) -> dict:
    return {"user": UserOut.model_validate(user).model_dump(mode="json")}


# ----------------------------------------------------------------------
# Super-admin: user management
# ----------------------------------------------------------------------

# Mounted at module top-level (no /auth prefix) to match legacy /admin/users URLs.
admin_router = APIRouter(prefix="/admin", tags=["admin"])


class UserListOut(BaseModel):
    users: List[UserOut]


class UserActionOut(BaseModel):
    message: str
    user: UserOut


@admin_router.get("/users", response_model=UserListOut)
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_super_admin),
) -> UserListOut:
    rows = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return UserListOut(users=[UserOut.model_validate(u) for u in rows])


@admin_router.post("/users/{user_id}/toggle", response_model=UserActionOut)
def toggle_admin(
    user_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(get_current_super_admin),
) -> UserActionOut:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if target.id == actor.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own admin status.",
        )
    target.is_admin = not target.is_admin
    db.commit()
    db.refresh(target)
    action = "promoted to admin" if target.is_admin else "removed from admin"
    return UserActionOut(
        message=f"{target.username} has been {action}.",
        user=UserOut.model_validate(target),
    )


@admin_router.post("/users/{user_id}/ban", response_model=UserActionOut)
def toggle_ban(
    user_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(get_current_super_admin),
) -> UserActionOut:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if target.id == actor.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot ban yourself.",
        )
    if target.is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot ban a super admin.",
        )
    target.is_active = not target.is_active
    db.commit()
    db.refresh(target)
    action = "unbanned" if target.is_active else "banned"
    return UserActionOut(
        message=f"{target.username} has been {action}.",
        user=UserOut.model_validate(target),
    )
