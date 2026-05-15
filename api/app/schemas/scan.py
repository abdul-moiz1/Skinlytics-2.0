from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel


class ConditionScore(BaseModel):
    name: str
    confidence: float


class TreatmentInfo(BaseModel):
    display_name: str
    treatment: str
    summary: List[str]


class QualityMetrics(BaseModel):
    """OpenCV-derived image-quality scores from the skin guard."""

    skin_ratio: float
    blur_score: float
    brightness: float


class AnalysisOut(BaseModel):
    id: int
    user_id: int
    image_filename: str
    condition: str
    confidence: float
    created_at: Optional[datetime]


class SkinTypeOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None


class ProductOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    image_filename: Optional[str] = None
    skin_type_id: int


class IngredientOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    skin_type_id: int


# `confidence_tier` is now binary: "abstain" if uncertainty thresholds
# trip (confidence < 70 / margin < 12 / entropy > 1.7), else "confident".
# Pre-inference rejections never reach the response — the router returns
# HTTP 422 instead.
ConfidenceTier = Literal["abstain", "confident"]


class ScanUploadResponse(BaseModel):
    analysis: AnalysisOut
    all_conditions: List[ConditionScore]
    treatment: TreatmentInfo
    treatment_key: str
    confidence_tier: ConfidenceTier
    margin: float
    entropy: float
    quality_metrics: QualityMetrics


class ScanResultResponse(BaseModel):
    analysis: AnalysisOut
    all_conditions: List[ConditionScore]
    treatment: TreatmentInfo
    treatment_key: str
    confidence_tier: ConfidenceTier
    margin: Optional[float] = None
    entropy: Optional[float] = None
    quality_metrics: Optional[QualityMetrics] = None
    skin_type: Optional[SkinTypeOut]
    products: List[ProductOut]
    ingredients: List[IngredientOut]


class ScanHistoryResponse(BaseModel):
    analyses: List[AnalysisOut]


class ScanValidateResponse(BaseModel):
    """Cheap pre-flight check: did the OpenCV guard accept the image?
    Used by the upload-preview UI before the user commits to running inference.
    """

    ok: bool
    quality_metrics: QualityMetrics
