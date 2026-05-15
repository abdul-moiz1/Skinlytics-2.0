"""Recommendation endpoints — port of Skinlytics/app/recommendation/routes.py
and api/recommendation.py.

Preserves the legacy `uploads/<filename>` prefix in `Product.image_filename`
so existing rows in the DB keep rendering the same images.
"""
from __future__ import annotations

import uuid
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_admin, get_db
from app.models import Ingredient, Product, SkinType, User
from app.schemas.recommendation import (
    IngredientCreateIn,
    IngredientEnvelope,
    IngredientListOut,
    IngredientOut,
    IngredientUpdateIn,
    MessageOut,
    ProductEnvelope,
    ProductListOut,
    ProductOut,
    RecommendationsOut,
    SkinTypeCreateIn,
    SkinTypeEnvelope,
    SkinTypeListOut,
    SkinTypeOut,
    SkinTypeUpdateIn,
)


# Verbatim from Skinlytics/app/recommendation/routes.py:11 (web) — the API copy
# differed by one phrase ("Use non-comedogenic moisturizers and sunscreen" vs
# "Use non-comedogenic (won't clog pores) moisturizers and sunscreen"); we keep
# the more descriptive web copy.
SKIN_TIPS: Dict[str, List[str]] = {
    "Oily": [
        "Wash your face twice daily with a gentle, oil-free cleanser.",
        "Use non-comedogenic (won't clog pores) moisturizers and sunscreen.",
        "Avoid touching your face frequently to prevent transferring oils.",
        "Use blotting papers throughout the day to absorb excess oil.",
        "Incorporate a clay mask once a week to draw out impurities.",
    ],
    "Dry": [
        "Use a gentle, hydrating cleanser that won't strip natural oils.",
        "Apply moisturizer immediately after washing while skin is still damp.",
        "Use a humidifier in dry environments to add moisture to the air.",
        "Avoid long, hot showers as they can further dry out your skin.",
        "Look for products with ceramides to strengthen your skin barrier.",
    ],
    "Combination": [
        "Use a gentle cleanser suitable for all skin types.",
        "Apply lighter moisturizer on oily areas and richer one on dry zones.",
        "Use a toner to help balance oil production across your face.",
        "Consider multi-masking: clay mask on T-zone, hydrating mask on cheeks.",
        "Exfoliate gently 1-2 times per week to maintain balance.",
    ],
    "Normal": [
        "Maintain your routine with a gentle daily cleanser.",
        "Use sunscreen every day to protect against UV damage.",
        "Stay hydrated and eat a balanced diet rich in antioxidants.",
        "Use a vitamin C serum in the morning for added protection.",
        "Don't over-complicate your routine — less is more for normal skin.",
    ],
    "Sensitive": [
        "Always patch-test new products before applying to your full face.",
        "Choose fragrance-free and hypoallergenic products.",
        "Avoid harsh exfoliants and opt for gentle chemical exfoliants instead.",
        "Protect your skin from extreme temperatures and wind.",
        "Keep your skincare routine simple with minimal products.",
    ],
}


ALLOWED_IMAGE_EXTS = {"jpg", "jpeg", "png"}

router = APIRouter(tags=["recommendation"])


def _save_product_image(image: UploadFile) -> str:
    """Save an uploaded product image and return the DB-stored filename
    (`uploads/product_<uuid>.<ext>`, matching legacy convention)."""
    raw = image.filename or "product.png"
    ext = raw.rsplit(".", 1)[-1].lower() if "." in raw else "png"
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG and PNG images are allowed.",
        )
    filename = f"product_{uuid.uuid4().hex}.{ext}"
    filepath = Path(settings.upload_path) / filename
    contents = image.file.read()
    if len(contents) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Maximum allowed size is 5 MB. Please choose a smaller image.",
        )
    filepath.write_bytes(contents)
    return f"uploads/{filename}"


# ---- Public ----

@router.get("/skin-types", response_model=SkinTypeListOut)
def list_skin_types(db: Session = Depends(get_db)) -> SkinTypeListOut:
    rows = db.scalars(select(SkinType).order_by(SkinType.name)).all()
    return SkinTypeListOut(
        skin_types=[SkinTypeOut.model_validate(s, from_attributes=True) for s in rows]
    )


@router.get("/recommendations/{skin_type_id}", response_model=RecommendationsOut)
def recommendations(skin_type_id: int, db: Session = Depends(get_db)) -> RecommendationsOut:
    skin_type = db.get(SkinType, skin_type_id)
    if skin_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skin type not found.")
    ingredients = [
        IngredientOut.model_validate(i, from_attributes=True)
        for i in db.scalars(select(Ingredient).where(Ingredient.skin_type_id == skin_type.id)).all()
    ]
    products = [
        ProductOut.model_validate(p, from_attributes=True)
        for p in db.scalars(select(Product).where(Product.skin_type_id == skin_type.id)).all()
    ]
    return RecommendationsOut(
        skin_type=SkinTypeOut.model_validate(skin_type, from_attributes=True),
        ingredients=ingredients,
        products=products,
        tips=SKIN_TIPS.get(skin_type.name, []),
    )


# ---- Admin: Products ----

@router.get("/admin/products", response_model=ProductListOut)
def admin_list_products(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> ProductListOut:
    rows = db.scalars(select(Product).order_by(Product.name)).all()
    return ProductListOut(
        products=[ProductOut.model_validate(p, from_attributes=True) for p in rows]
    )


@router.post(
    "/admin/products",
    response_model=ProductEnvelope,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_product(
    name: str = Form(...),
    description: Optional[str] = Form(default=""),
    skin_type_id: int = Form(...),
    image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> ProductEnvelope:
    name = name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Name and skin_type_id are required.")
    image_filename = _save_product_image(image) if image and image.filename else None
    product = Product(
        name=name,
        description=(description or "").strip() or None,
        image_filename=image_filename,
        skin_type_id=skin_type_id,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return ProductEnvelope(product=ProductOut.model_validate(product, from_attributes=True))


@router.put("/admin/products/{product_id}", response_model=ProductEnvelope)
def admin_update_product(
    product_id: int,
    name: Optional[str] = Form(default=None),
    description: Optional[str] = Form(default=None),
    skin_type_id: Optional[int] = Form(default=None),
    image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> ProductEnvelope:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    if name is not None:
        product.name = name.strip()
    if description is not None:
        product.description = description.strip() or None
    if skin_type_id is not None:
        product.skin_type_id = skin_type_id
    if image and image.filename:
        product.image_filename = _save_product_image(image)
    db.commit()
    db.refresh(product)
    return ProductEnvelope(product=ProductOut.model_validate(product, from_attributes=True))


@router.delete("/admin/products/{product_id}", response_model=MessageOut)
def admin_delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> MessageOut:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    db.delete(product)
    db.commit()
    return MessageOut(message="Product deleted.")


# ---- Admin: Skin Types ----

@router.post(
    "/admin/skin-types",
    response_model=SkinTypeEnvelope,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_skin_type(
    payload: SkinTypeCreateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> SkinTypeEnvelope:
    skin_type = SkinType(name=payload.name.strip(), description=(payload.description or "").strip() or None)
    db.add(skin_type)
    db.commit()
    db.refresh(skin_type)
    return SkinTypeEnvelope(skin_type=SkinTypeOut.model_validate(skin_type, from_attributes=True))


@router.put("/admin/skin-types/{skin_type_id}", response_model=SkinTypeEnvelope)
def admin_update_skin_type(
    skin_type_id: int,
    payload: SkinTypeUpdateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> SkinTypeEnvelope:
    skin_type = db.get(SkinType, skin_type_id)
    if skin_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skin type not found.")
    data = payload.model_dump(exclude_unset=True)
    if "name" in data:
        skin_type.name = data["name"].strip()
    if "description" in data:
        skin_type.description = (data["description"] or "").strip() or None
    db.commit()
    db.refresh(skin_type)
    return SkinTypeEnvelope(skin_type=SkinTypeOut.model_validate(skin_type, from_attributes=True))


@router.delete("/admin/skin-types/{skin_type_id}", response_model=MessageOut)
def admin_delete_skin_type(
    skin_type_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> MessageOut:
    skin_type = db.get(SkinType, skin_type_id)
    if skin_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skin type not found.")
    db.delete(skin_type)
    db.commit()
    return MessageOut(message="Skin type deleted.")


# ---- Admin: Ingredients ----

@router.get("/admin/ingredients", response_model=IngredientListOut)
def admin_list_ingredients(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> IngredientListOut:
    rows = db.scalars(select(Ingredient).order_by(Ingredient.name)).all()
    return IngredientListOut(
        ingredients=[IngredientOut.model_validate(i, from_attributes=True) for i in rows]
    )


@router.post(
    "/admin/ingredients",
    response_model=IngredientEnvelope,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_ingredient(
    payload: IngredientCreateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> IngredientEnvelope:
    ingredient = Ingredient(
        name=payload.name.strip(),
        description=(payload.description or "").strip() or None,
        skin_type_id=payload.skin_type_id,
    )
    db.add(ingredient)
    db.commit()
    db.refresh(ingredient)
    return IngredientEnvelope(ingredient=IngredientOut.model_validate(ingredient, from_attributes=True))


@router.put("/admin/ingredients/{ingredient_id}", response_model=IngredientEnvelope)
def admin_update_ingredient(
    ingredient_id: int,
    payload: IngredientUpdateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> IngredientEnvelope:
    ingredient = db.get(Ingredient, ingredient_id)
    if ingredient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found.")
    data = payload.model_dump(exclude_unset=True)
    if "name" in data:
        ingredient.name = data["name"].strip()
    if "description" in data:
        ingredient.description = (data["description"] or "").strip() or None
    if "skin_type_id" in data and data["skin_type_id"] is not None:
        ingredient.skin_type_id = data["skin_type_id"]
    db.commit()
    db.refresh(ingredient)
    return IngredientEnvelope(ingredient=IngredientOut.model_validate(ingredient, from_attributes=True))


@router.delete("/admin/ingredients/{ingredient_id}", response_model=MessageOut)
def admin_delete_ingredient(
    ingredient_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> MessageOut:
    ingredient = db.get(Ingredient, ingredient_id)
    if ingredient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found.")
    db.delete(ingredient)
    db.commit()
    return MessageOut(message="Ingredient deleted.")
