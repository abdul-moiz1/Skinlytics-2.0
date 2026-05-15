"""Scan upload, result, and history endpoints.

This is the keystone of Phase 2C: the upload endpoint runs the real PyTorch
model (no more mock) and stores enough on the Analysis row that the result
page is cheap (no re-inference).
"""
from __future__ import annotations

import json
import logging
import uuid
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, get_db
from app.ml.analyzer import analyze_skin, confidence_tier
from app.ml.skin_guard import NotASkinImageError
from app.models import Analysis, Ingredient, Product, SkinType, User
from app.schemas.scan import (
    AnalysisOut,
    ConditionScore,
    IngredientOut,
    ProductOut,
    QualityMetrics,
    ScanHistoryResponse,
    ScanResultResponse,
    ScanUploadResponse,
    ScanValidateResponse,
    SkinTypeOut,
    TreatmentInfo,
)


logger = logging.getLogger("skinlytics.scan")

router = APIRouter(prefix="/scan", tags=["scan"])

ALLOWED_EXTS = {"jpg", "jpeg", "png"}


# Best-effort mapping from disease class -> existing skin_type name so the
# result page can still surface relevant products + ingredients (parity with
# legacy result.html which always showed a products section).
# Disease-specific entries cover the real PyTorch output classes; the legacy
# mock outputs (Acne / Dryness / etc.) are kept so existing rows in the DB
# render the same as before.
DISEASE_TO_SKIN_TYPE: dict[str, str] = {
    # Real PyTorch output (cleaned class names)
    "Eczema": "Sensitive",
    "Atopic Dermatitis": "Sensitive",
    "Psoriasis pictures Lichen Planus and related diseases": "Sensitive",
    "Tinea Ringworm Candidiasis and other Fungal Infections": "Normal",
    "Seborrheic Keratoses and other Benign Tumors": "Normal",
    "Benign Keratosis-like Lesions": "Normal",
    "Melanocytic Nevi": "Normal",
    "Basal Cell Carcinoma": "Normal",
    "Melanoma": "Normal",
    "Warts Molluscum and other Viral Infections": "Normal",
    # Legacy mock outputs preserved for old rows in the DB
    "Acne": "Oily",
    "Dryness": "Dry",
    "Oiliness": "Oily",
    "Hyperpigmentation": "Combination",
    "Normal": "Normal",
}


def _ext_from_filename(filename: str | None) -> str:
    name = filename or "capture.png"
    return name.rsplit(".", 1)[-1].lower() if "." in name else "png"


def _friendly_rejection_message(reason: str) -> str:
    """Translate the OpenCV guard's terse reason string into a single short,
    user-facing sentence. Picks the most actionable cue and avoids piling
    every failed check into the toast."""
    r = reason.lower()
    if "blurry" in r:
        return "The image looks blurry. Please retake the photo with a steady camera and good focus."
    if "too dark" in r:
        return "The image is too dark. Please retake the photo in better lighting."
    if "product or packaging" in r or "too colorful" in r or "sharp edges" in r:
        return "This looks like a product or non-skin photo. Please upload a close-up of the affected skin area."
    if "fragmented" in r:
        return "We couldn't find a clear skin region. Please fill the frame with the affected skin area."
    if "missing from the center" in r or "too little skin" in r:
        return "We couldn't detect skin in the photo. Please upload a clear close-up of the affected area."
    return "This doesn't look like a skin photo. Please upload a clear close-up of the affected skin area."


@router.post("/upload", response_model=ScanUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload(
    image: UploadFile = File(..., description="JPG or PNG, max 5 MB"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ScanUploadResponse:
    ext = _ext_from_filename(image.filename)
    if ext not in ALLOWED_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG and PNG images are allowed.",
        )

    # Read and length-check (CORS middleware already handles Content-Length, but
    # multipart parts can lie about size; verify against actual bytes).
    contents = await image.read()
    if len(contents) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Maximum allowed size is 5 MB. Please choose a smaller image.",
        )
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image provided.",
        )

    filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = Path(settings.upload_path) / filename
    filepath.write_bytes(contents)

    try:
        result = analyze_skin(str(filepath))
    except NotASkinImageError as exc:
        # Hard reject: clean up the uploaded file, no Analysis row stored
        filepath.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=_friendly_rejection_message(exc.reason),
        ) from exc
    except FileNotFoundError as exc:
        # Model checkpoint missing — clean up uploaded file
        filepath.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:  # corrupt image, etc.
        filepath.unlink(missing_ok=True)
        logger.exception("Inference failed")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not analyze image. The file may be corrupt or not a real image.",
        ) from exc

    # Persist the auto-cropped close-up back to disk so the result page
    # shows the tight framing the model classified, not the raw wide shot.
    # We use the display_image (original resolution, just cropped) — not
    # the 224x224 CLAHE-normalized model input, which would render pixelated.
    try:
        display = result.pop("display_image", None)
        if display is not None:
            display.convert("RGB").save(filepath, "JPEG", quality=92)
    except Exception:  # never block storing the analysis row
        logger.exception("Failed to overwrite upload with cropped display image")

    analysis = Analysis(
        user_id=user.id,
        image_filename=filename,
        condition=result["condition"],
        confidence=result["confidence"],
        top_predictions_json=json.dumps(result["all_conditions"]),
        treatment_key=result["treatment_key"],
        margin=result["margin"],
        entropy=result["entropy"],
        quality_metrics_json=json.dumps(result["quality_metrics"]),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return ScanUploadResponse(
        analysis=AnalysisOut.model_validate(analysis, from_attributes=True),
        all_conditions=[ConditionScore(**c) for c in result["all_conditions"]],
        treatment=TreatmentInfo(**result["treatment"]),
        treatment_key=result["treatment_key"],
        confidence_tier=result["confidence_tier"],
        margin=result["margin"],
        entropy=result["entropy"],
        quality_metrics=QualityMetrics(**result["quality_metrics"]),
    )


@router.post("/validate", response_model=ScanValidateResponse)
async def validate(
    image: UploadFile = File(..., description="JPG or PNG, max 5 MB"),
    _user: User = Depends(get_current_user),
) -> ScanValidateResponse:
    """Cheap pre-flight: run only the OpenCV guard on the upload, don't run
    the model and don't store anything. Used by the preview UI to give the
    user fast feedback ('looks good' / 'try a different photo') before they
    commit to a full analysis.

    Returns 200 with quality_metrics on accept, 422 with detail on reject.
    """
    from PIL import Image as PILImage
    from io import BytesIO
    from app.ml.skin_guard import (
        NotASkinImageError,
        analyze_image_with_opencv,
    )

    ext = _ext_from_filename(image.filename)
    if ext not in ALLOWED_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG and PNG images are allowed.",
        )
    contents = await image.read()
    if len(contents) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Maximum allowed size is 5 MB. Please choose a smaller image.",
        )
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image provided.",
        )

    try:
        pil = PILImage.open(BytesIO(contents))
        guard = analyze_image_with_opencv(pil)
    except Exception as exc:
        logger.exception("Validate failed")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not read image. The file may be corrupt.",
        ) from exc

    if not guard.is_skin:
        # Reuse the same friendly translation the upload endpoint uses
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=_friendly_rejection_message(guard.reason),
        )

    return ScanValidateResponse(
        ok=True,
        quality_metrics=QualityMetrics(
            skin_ratio=round(guard.skin_ratio, 4),
            blur_score=round(guard.blur_score, 2),
            brightness=round(guard.brightness, 2),
        ),
    )


def _resolve_skin_type_for_condition(db: Session, condition: str) -> SkinType | None:
    name = DISEASE_TO_SKIN_TYPE.get(condition, "Normal")
    return db.scalar(select(SkinType).where(SkinType.name == name))


def _load_treatment_for(treatment_key: str | None) -> TreatmentInfo:
    """Fall back to running the analyzer's lookup if the row predates Phase 2C
    (legacy rows have no treatment_key)."""
    from app.ml.analyzer import _TREATMENTS  # type: ignore

    if _TREATMENTS is None:
        # ML not loaded; force load so we can read treatments.json
        from app.ml.analyzer import load_model

        load_model()
        from app.ml.analyzer import _TREATMENTS  # type: ignore  # noqa: F401

    from app.ml.analyzer import _TREATMENTS as TR

    key = treatment_key or "default"
    payload = TR.get(key, TR["default"]) if TR else {
        "display_name": "General Skin Condition",
        "treatment": "",
        "summary": [],
    }
    return TreatmentInfo(**payload)


@router.get("/result/{analysis_id}", response_model=ScanResultResponse)
def result(
    analysis_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ScanResultResponse:
    analysis = db.get(Analysis, analysis_id)
    if analysis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
    if analysis.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # all_conditions: rebuild from stored JSON if present; legacy rows have only top-1
    if analysis.top_predictions_json:
        try:
            all_conditions = [ConditionScore(**c) for c in json.loads(analysis.top_predictions_json)]
        except (json.JSONDecodeError, TypeError):
            all_conditions = [ConditionScore(name=analysis.condition, confidence=analysis.confidence)]
    else:
        all_conditions = [ConditionScore(name=analysis.condition, confidence=analysis.confidence)]

    treatment = _load_treatment_for(analysis.treatment_key)

    skin_type = _resolve_skin_type_for_condition(db, analysis.condition)
    products: List[ProductOut] = []
    ingredients: List[IngredientOut] = []
    skin_type_out: SkinTypeOut | None = None
    if skin_type is not None:
        skin_type_out = SkinTypeOut.model_validate(skin_type, from_attributes=True)
        products = [
            ProductOut.model_validate(p, from_attributes=True)
            for p in db.scalars(select(Product).where(Product.skin_type_id == skin_type.id)).all()
        ]
        ingredients = [
            IngredientOut.model_validate(i, from_attributes=True)
            for i in db.scalars(select(Ingredient).where(Ingredient.skin_type_id == skin_type.id)).all()
        ]

    # Reconstruct quality metrics + tier from stored fields. Legacy rows
    # (Phase 2C and earlier) have NULL margin/entropy/quality_metrics_json,
    # so we fall back to the simple confidence-only tier in that case.
    quality_metrics = None
    if analysis.quality_metrics_json:
        try:
            quality_metrics = QualityMetrics(**json.loads(analysis.quality_metrics_json))
        except (json.JSONDecodeError, TypeError, ValueError):
            quality_metrics = None

    if analysis.margin is not None and analysis.entropy is not None:
        from app.ml.skin_guard import should_abstain

        tier = (
            "abstain"
            if should_abstain(analysis.confidence, analysis.margin, analysis.entropy)
            else "confident"
        )
    else:
        tier = confidence_tier(analysis.confidence)

    return ScanResultResponse(
        analysis=AnalysisOut.model_validate(analysis, from_attributes=True),
        all_conditions=all_conditions,
        treatment=treatment,
        treatment_key=analysis.treatment_key or "default",
        confidence_tier=tier,
        margin=analysis.margin,
        entropy=analysis.entropy,
        quality_metrics=quality_metrics,
        skin_type=skin_type_out,
        products=products,
        ingredients=ingredients,
    )


@router.get("/history", response_model=ScanHistoryResponse)
def history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ScanHistoryResponse:
    rows = db.scalars(
        select(Analysis).where(Analysis.user_id == user.id).order_by(Analysis.created_at.desc())
    ).all()
    return ScanHistoryResponse(
        analyses=[AnalysisOut.model_validate(r, from_attributes=True) for r in rows]
    )
