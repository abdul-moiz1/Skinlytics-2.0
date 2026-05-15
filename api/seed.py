"""Idempotent seed script. Run after `alembic upgrade head`.

Creates the default super-admin and the 5 baseline skin types. Safe to re-run.

Usage:
    cd api
    venv\\Scripts\\Activate.ps1
    python seed.py
"""
from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import SkinType, User


SKIN_TYPES = [
    ("Oily", "Skin that produces excess sebum, leading to a shiny appearance and enlarged pores."),
    ("Dry", "Skin that lacks moisture, often feeling tight, rough, or flaky."),
    ("Combination", "Skin that is oily in some areas (T-zone) and dry in others."),
    ("Normal", "Well-balanced skin that is neither too oily nor too dry."),
    ("Sensitive", "Skin that reacts easily to products and environmental factors, prone to redness and irritation."),
]


def seed() -> None:
    db = SessionLocal()
    try:
        existing_admin = db.scalar(select(User).where(User.is_admin.is_(True)))
        if existing_admin is None:
            admin = User(
                username="admin",
                email="admin@skinlytics.com",
                password_hash=hash_password("admin123"),
                is_admin=True,
                is_super_admin=True,
                is_active=True,
            )
            db.add(admin)
            print("Created super-admin user (admin / admin123)")
        else:
            print(f"Admin already exists: {existing_admin.username}")

        existing_count = db.scalar(select(SkinType).limit(1))
        if existing_count is None:
            for name, description in SKIN_TYPES:
                db.add(SkinType(name=name, description=description))
            print(f"Inserted {len(SKIN_TYPES)} default skin types")
        else:
            print("Skin types already present; skipping")

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
