"""PyTorch inference for skin disease classification.

Adapted from ml/streamlit_app.py — same model, same transforms, same treatment
mapping. Differences:
  * No Streamlit decorators. Module-level singleton with a lock.
  * Returns top-K predictions plus a treatment dict and a confidence tier.
  * Lookup of treatments.json is local (api/app/ml/treatments.json) so the
    package is self-contained.

Threshold tiers mirror ml/streamlit_app.py (185-194):
  * confidence  < 20%   -> "low"        (likely unclear / non-skin image)
  * confidence  < 40%   -> "warning"    (model uncertain, advise caution)
  * confidence >= 40%   -> "confident"  (typical actionable result)
"""
from __future__ import annotations

import json
import logging
import re
import threading
from pathlib import Path
from typing import List, Optional, Tuple

import torch
import torch.nn as nn
from PIL import Image
from torchvision import transforms
from torchvision.models import efficientnet_b0

from app.core.config import settings


logger = logging.getLogger("skinlytics.ml")

_TREATMENTS_PATH = Path(__file__).parent / "treatments.json"
_DEVICE = torch.device("cpu")  # CPU-only inference (matches Streamlit app)

# Singleton state, guarded by _LOCK
_LOCK = threading.Lock()
_MODEL: Optional[nn.Module] = None
_CLASS_NAMES: Optional[List[str]] = None
_CLEAN_CLASS_NAMES: Optional[List[str]] = None
_TREATMENTS: Optional[dict] = None
_TRANSFORM: Optional[transforms.Compose] = None


def _build_architecture(num_classes: int) -> nn.Module:
    """Architecture matching the trained checkpoint (ml/streamlit_app.py:20)."""
    model = efficientnet_b0(weights=None)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, num_classes)
    return model


def clean_class_name(name: str) -> str:
    """Strip leading indices and trailing counts from raw folder names.

    Same regex as ml/streamlit_app.py:47.
    """
    name = re.sub(r"^\s*\d+[\.)\-\s]*", "", name)
    name = re.sub(r"\s+\d+[\d\.kK]*$", "", name)
    return name.strip().strip("-").strip()


def class_to_treatment_key(predicted_label: str) -> str:
    """Map a (possibly noisy) dataset label to a key in treatments.json.

    Mirrors ml/streamlit_app.py:91.
    """
    label = predicted_label.lower()
    if "eczema" in label:
        return "eczema"
    if "tinea" in label or "ringworm" in label or "candidiasis" in label:
        return "tinea"
    if "seborrheic" in label:
        return "seborrheic_keratoses"
    if "psoriasis" in label or "lichen" in label:
        return "psoriasis"
    if "benign keratosis" in label or "bkl" in label:
        return "bkl"
    if "melanocytic nevi" in label or "nv" in label or "mnv" in label:
        return "mnv"
    if "basal cell carcinoma" in label or "bcc" in label:
        return "bcc"
    if "atopic dermatitis" in label:
        return "atopic_dermatitis"
    if "melanoma" in label:
        return "melanoma"
    if "warts" in label or "molluscum" in label or "viral" in label:
        return "warts"
    return "default"


def _build_transform() -> transforms.Compose:
    return transforms.Compose(
        [
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )


def load_model() -> None:
    """Load checkpoint and warm caches. Idempotent. Thread-safe.

    Called eagerly from FastAPI lifespan and lazily on first analyze.
    """
    global _MODEL, _CLASS_NAMES, _CLEAN_CLASS_NAMES, _TREATMENTS, _TRANSFORM

    with _LOCK:
        if _MODEL is not None:
            return

        model_path = settings.model_full_path
        if not model_path.exists():
            raise FileNotFoundError(
                f"Model checkpoint not found at {model_path}. "
                "Run training first or set MODEL_PATH in api/.env."
            )

        if not _TREATMENTS_PATH.exists():
            raise FileNotFoundError(f"Missing treatments.json at {_TREATMENTS_PATH}")

        logger.info("Loading PyTorch checkpoint from %s ...", model_path)
        checkpoint = torch.load(model_path, map_location=_DEVICE, weights_only=False)
        class_names: List[str] = checkpoint["class_names"]

        model = _build_architecture(num_classes=len(class_names)).to(_DEVICE)
        model.load_state_dict(checkpoint["model_state_dict"])
        model.eval()

        _MODEL = model
        _CLASS_NAMES = class_names
        _CLEAN_CLASS_NAMES = [clean_class_name(n) for n in class_names]
        _TRANSFORM = _build_transform()

        with open(_TREATMENTS_PATH, "r", encoding="utf-8") as fh:
            _TREATMENTS = json.load(fh)

        logger.info("ML model loaded: %d classes", len(class_names))


def _predict(image: Image.Image, k: int = 5) -> Tuple[List[Tuple[int, float]], float, float]:
    """Run a single forward pass.

    Returns: (top-k as [(class_idx, probability_pct), ...], margin_pct, entropy_nats)
      * margin = top1_pct - top2_pct  (how decisive the top pick is)
      * entropy = -Σ p·log(p)         (uncertainty across all classes)
    """
    assert _MODEL is not None and _TRANSFORM is not None
    tensor = _TRANSFORM(image.convert("RGB")).unsqueeze(0).to(_DEVICE)
    with torch.no_grad():
        logits = _MODEL(tensor)
        probs = torch.softmax(logits, dim=1).squeeze(0)
    topk = min(k, probs.numel())
    values, indices = torch.topk(probs, topk)
    top_list = [(int(idx.item()), float(val.item()) * 100.0) for val, idx in zip(values, indices)]
    margin_pct = (
        top_list[0][1] - top_list[1][1] if len(top_list) >= 2 else top_list[0][1]
    )
    entropy = float(-(probs * torch.log(probs.clamp_min(1e-8))).sum().item())
    return top_list, margin_pct, entropy


def analyze_skin(image_path: str | Path) -> dict:
    """Run the full pipeline: skin guard → CLAHE-normalized inference → abstention.

    Raises:
        NotASkinImageError — if the OpenCV pre-check determines the image is
            not a skin close-up (car, packaging, blurry, dark, fragmented…).

    Output schema (when accepted):
      {
        "condition": str, "confidence": float, "all_conditions": [...],
        "treatment": {...}, "treatment_key": str,
        "confidence_tier": "abstain" | "confident",
        "margin": float, "entropy": float,
        "quality_metrics": {"skin_ratio": float, "blur_score": float, "brightness": float},
      }
    """
    from app.ml.skin_guard import (
        NotASkinImageError,
        analyze_image_with_opencv,
        should_abstain,
    )

    if _MODEL is None:
        load_model()
    assert _CLASS_NAMES is not None and _CLEAN_CLASS_NAMES is not None and _TREATMENTS is not None

    raw_image = Image.open(image_path)

    guard = analyze_image_with_opencv(raw_image)
    if not guard.is_skin:
        raise NotASkinImageError(
            guard.reason,
            skin_ratio=guard.skin_ratio,
            blur_score=guard.blur_score,
            brightness=guard.brightness,
        )

    # Inference on the CLAHE-normalized image (matches supervisor's Streamlit flow)
    topk, margin_pct, entropy = _predict(guard.normalized_image, k=5)

    top_idx, top_conf = topk[0]
    top_raw = _CLASS_NAMES[top_idx]
    top_clean = _CLEAN_CLASS_NAMES[top_idx]

    treatment_key = class_to_treatment_key(top_raw)
    treatment = _TREATMENTS.get(treatment_key, _TREATMENTS["default"])

    all_conditions = [
        {"name": _CLEAN_CLASS_NAMES[idx], "confidence": round(conf, 2)}
        for idx, conf in topk
    ]

    abstain = should_abstain(top_conf, margin_pct, entropy)
    tier = "abstain" if abstain else "confident"

    return {
        "condition": top_clean,
        "confidence": round(top_conf, 2),
        "margin": round(margin_pct, 2),
        "entropy": round(entropy, 4),
        "all_conditions": all_conditions,
        "treatment": treatment,
        "treatment_key": treatment_key,
        "confidence_tier": tier,
        "quality_metrics": {
            "skin_ratio": round(guard.skin_ratio, 4),
            "blur_score": round(guard.blur_score, 2),
            "brightness": round(guard.brightness, 2),
        },
        # The auto-cropped, ORIGINAL-RESOLUTION display image. The router
        # writes this back to disk so the result page shows the close-up
        # the model actually classified (not the raw wide shot).
        # We deliberately store the display version, not the 224x224
        # CLAHE-normalized model input — that would look pixelated.
        "display_image": guard.display_image,
    }


# Kept for backward import compatibility. Old callers (router) should use
# the tier returned by `analyze_skin()` instead.
def confidence_tier(confidence: float) -> str:
    """DEPRECATED. Returns "confident" if >= MIN_CONFIDENCE else "abstain"."""
    from app.ml.skin_guard import MIN_CONFIDENCE
    return "confident" if confidence >= MIN_CONFIDENCE else "abstain"
