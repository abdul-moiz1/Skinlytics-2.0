"""Heuristic image-content guard + uncertainty abstention.

Lifts the supervisor's logic from `ml/streamlit_app.py` (function
`analyze_image_with_opencv` and `should_abstain`). The classifier is trained
on 10 specific skin-disease classes and will confidently misclassify any
out-of-distribution image (a car becomes "Warts/Molluscum/Viral Infections"),
so we run cheap heuristic checks BEFORE invoking the model:

  * YCrCb skin-color mask, plus a center-region ratio (skin must be in the
    middle of the frame, not just at the edges)
  * connected-components on the cleaned skin mask (one coherent skin region,
    not 50 little patches)
  * Laplacian-variance blur score
  * brightness mean (rejects pitch-black images)
  * Canny edge density + Sobel texture variance + HSV saturation mean — used
    together as a "looks like a packaging / product photo" heuristic
  * CLAHE + bilateral filter normalization on the L channel; the normalized
    image is what gets fed to the model so prediction is more stable

`should_abstain()` is the post-inference uncertainty check: too low confidence,
too small top-1 margin, or too high softmax entropy → don't show a disease label.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np
from PIL import Image


# ----- Guard thresholds -----
#
# The supervisor's original thresholds (in `skin py scripts/streamlit_app.py`)
# were calibrated for clean close-ups and rejected real skin-disease photos
# (rashes break the skin mask into many small components; inflamed skin pushes
# saturation high; lesion edges drive edge density up). These relaxed values
# accept the kinds of photos this app actually sees while still rejecting
# clearly-not-skin uploads (cars, packaging, pitch-black frames, severe blur).
#
# Tuning notes:
#   * fragmentation: rashes & lesions naturally produce 10s of disconnected
#     skin patches, so MAX_SKIN_COMPONENTS is generous and we only require
#     SOME coherent skin region (largest_component_ratio >= 0.05).
#   * edges/texture/saturation: relaxed to accommodate inflamed skin; the
#     "likely product" heuristic still fires when ALL of high-edge + high-
#     texture + high-saturation + low-skin-ratio combine.
#   * uncertainty thresholds remain strict (MIN_CONFIDENCE / MIN_MARGIN /
#     MAX_ENTROPY) so out-of-distribution images that slip past the heuristic
#     guard still surface as "abstain" rather than a fake disease label.

MIN_CONFIDENCE = 70.0
MIN_MARGIN = 12.0
MAX_ENTROPY = 1.7
MIN_SKIN_RATIO = 0.05
MIN_CENTER_SKIN_RATIO = 0.08
MIN_SKIN_COMPONENTS = 1
MAX_SKIN_COMPONENTS = 40
MIN_LARGEST_COMPONENT_RATIO = 0.05
MAX_EDGE_DENSITY = 0.40
MIN_TEXTURE_SCORE = 80.0
MAX_SATURATION_MEAN = 200.0
MIN_BLUR_SCORE = 20.0
MIN_BRIGHTNESS = 25.0


@dataclass(frozen=True)
class SkinGuardResult:
    """What the OpenCV pre-check returns.

    Two images come back:
      * `normalized_image` — 224x224 CLAHE+bilateral version, fed to the model.
      * `display_image`    — auto-cropped close-up at the ORIGINAL upload
        resolution. Saved to disk and shown on the result page so the user
        sees a high-quality tight framing (not the 224x224 model input).
    """

    normalized_image: Image.Image
    display_image: Image.Image
    is_skin: bool
    skin_ratio: float
    blur_score: float
    brightness: float
    reason: str


class NotASkinImageError(Exception):
    """Raised when the OpenCV guard rejects an upload before inference."""

    def __init__(self, reason: str, *, skin_ratio: float = 0.0, blur_score: float = 0.0, brightness: float = 0.0):
        super().__init__(reason)
        self.reason = reason
        self.skin_ratio = skin_ratio
        self.blur_score = blur_score
        self.brightness = brightness

    def metrics(self) -> dict:
        return {
            "skin_ratio": round(self.skin_ratio, 4),
            "blur_score": round(self.blur_score, 2),
            "brightness": round(self.brightness, 2),
        }


def _auto_crop_to_skin(rgb: np.ndarray) -> tuple[np.ndarray, bool]:
    """Find the largest skin region and crop to its bounding box (with 15% padding).

    The whole point: a wide-shot of an arm with a small rash patch becomes
    a tight close-up that the model can actually classify, AND that the
    downstream guard checks (center_skin_ratio etc.) easily pass.

    Returns:
        (cropped_rgb, was_cropped). Falls back to the original array when:
          * the YCrCb skin mask finds no region,
          * the largest region covers <3% of the image (no useful subject),
          * the proposed crop covers >92% of the image (no win).
    """
    ycrcb = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb)
    mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))
    # Aggressive close to bridge gaps in lesioned/rashy skin
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n_labels, _labels, stats, _centroids = cv2.connectedComponentsWithStats(
        mask, connectivity=8
    )
    if n_labels <= 1:
        return rgb, False

    areas = stats[1:, cv2.CC_STAT_AREA]
    biggest = int(np.argmax(areas)) + 1  # +1 because index 0 is background
    area = float(stats[biggest, cv2.CC_STAT_AREA])
    if area / float(mask.size) < 0.03:
        return rgb, False

    x = int(stats[biggest, cv2.CC_STAT_LEFT])
    y = int(stats[biggest, cv2.CC_STAT_TOP])
    w = int(stats[biggest, cv2.CC_STAT_WIDTH])
    h = int(stats[biggest, cv2.CC_STAT_HEIGHT])
    H, W = rgb.shape[:2]

    pad_x = int(0.15 * w)
    pad_y = int(0.15 * h)
    x0 = max(0, x - pad_x)
    y0 = max(0, y - pad_y)
    x1 = min(W, x + w + pad_x)
    y1 = min(H, y + h + pad_y)
    crop_area = (x1 - x0) * (y1 - y0)
    if crop_area / float(W * H) > 0.92:
        return rgb, False

    return rgb[y0:y1, x0:x1], True


def analyze_image_with_opencv(image: Image.Image) -> SkinGuardResult:
    """Detect skin coverage + image quality, auto-crop to the skin region,
    normalize the image for inference.

    Pipeline:
      1. Auto-crop to the largest skin component (bounding box + padding).
      2. Resize to 224x224 for cheap downstream metrics + the model.
      3. Compute skin mask, edge/blur/brightness/saturation/texture scores.
      4. CLAHE + bilateral-filter normalize for the model.
      5. Decide is_skin via the (loosened) thresholds.

    Body is a near-verbatim port of `skin py scripts/streamlit_app.py:143-222`,
    plus the auto-crop step at the front.
    """
    rgb_image = image.convert("RGB")
    rgb_array = np.array(rgb_image)

    if rgb_array.size == 0:
        return SkinGuardResult(
            normalized_image=rgb_image,
            display_image=rgb_image,
            is_skin=False,
            skin_ratio=0.0,
            blur_score=0.0,
            brightness=0.0,
            reason="Empty image",
        )

    # Auto-zoom into the dominant skin region BEFORE all downstream analysis.
    # Keep the cropped *full-resolution* version aside as the display image.
    rgb_array, _was_cropped = _auto_crop_to_skin(rgb_array)
    display_image = Image.fromarray(rgb_array)

    resized = cv2.resize(rgb_array, (224, 224), interpolation=cv2.INTER_AREA)

    # ----- skin-color mask in YCrCb -----
    ycrcb = cv2.cvtColor(resized, cv2.COLOR_RGB2YCrCb)
    skin_mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))
    skin_ratio = float(cv2.countNonZero(skin_mask)) / float(skin_mask.size)

    h, w = skin_mask.shape[:2]
    center_mask = skin_mask[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)]
    center_skin_ratio = (
        float(cv2.countNonZero(center_mask)) / float(center_mask.size)
        if center_mask.size
        else 0.0
    )

    # Morphological cleanup + connected-component analysis
    cleaned_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cleaned_mask = cv2.morphologyEx(cleaned_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    num_labels, _labels, stats, _centroids = cv2.connectedComponentsWithStats(
        cleaned_mask, connectivity=8
    )
    component_areas = [int(stats[i, cv2.CC_STAT_AREA]) for i in range(1, num_labels)]
    skin_components = len(component_areas)
    largest_component_ratio = (
        max(component_areas) / float(cleaned_mask.size) if component_areas else 0.0
    )

    # ----- quality scores -----
    grayscale = cv2.cvtColor(resized, cv2.COLOR_RGB2GRAY)
    blur_score = float(cv2.Laplacian(grayscale, cv2.CV_64F).var())
    brightness = float(np.mean(grayscale))
    edges = cv2.Canny(grayscale, 80, 160)
    edge_density = float(cv2.countNonZero(edges)) / float(edges.size)
    texture_score = float(
        cv2.Sobel(grayscale, cv2.CV_64F, 1, 0, ksize=3).var()
        + cv2.Sobel(grayscale, cv2.CV_64F, 0, 1, ksize=3).var()
    )

    hsv = cv2.cvtColor(resized, cv2.COLOR_RGB2HSV)
    saturation_mean = float(np.mean(hsv[:, :, 1]))

    # ----- CLAHE + bilateral filter normalization (fed to the model) -----
    lab = cv2.cvtColor(resized, cv2.COLOR_RGB2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_channel = clahe.apply(l_channel)
    normalized_lab = cv2.merge((l_channel, a_channel, b_channel))
    normalized_rgb = cv2.cvtColor(normalized_lab, cv2.COLOR_LAB2RGB)
    normalized_rgb = cv2.bilateralFilter(normalized_rgb, d=5, sigmaColor=50, sigmaSpace=50)

    # ----- combined heuristics -----
    likely_product = (
        edge_density > MAX_EDGE_DENSITY
        and texture_score > MIN_TEXTURE_SCORE
        and saturation_mean > MAX_SATURATION_MEAN
        and skin_ratio < 0.45
    )
    fragmented_skin = skin_components > MAX_SKIN_COMPONENTS or (
        skin_components >= MIN_SKIN_COMPONENTS
        and largest_component_ratio < MIN_LARGEST_COMPONENT_RATIO
    )

    is_skin = (
        skin_ratio >= MIN_SKIN_RATIO
        and center_skin_ratio >= MIN_CENTER_SKIN_RATIO
        and blur_score >= MIN_BLUR_SCORE
        and brightness >= MIN_BRIGHTNESS
        and not likely_product
        and not fragmented_skin
    )

    reason_parts: list[str] = []
    if skin_ratio < MIN_SKIN_RATIO:
        reason_parts.append("too little skin-colored area")
    if center_skin_ratio < MIN_CENTER_SKIN_RATIO:
        reason_parts.append("skin is missing from the center")
    if likely_product:
        reason_parts.append("image looks like a product or packaging photo")
    if fragmented_skin:
        reason_parts.append("skin-like region is fragmented or too small")
    if edge_density > MAX_EDGE_DENSITY:
        reason_parts.append("too many sharp edges for a skin photo")
    if saturation_mean > MAX_SATURATION_MEAN:
        reason_parts.append("image is too colorful for a close-up skin photo")
    if blur_score < MIN_BLUR_SCORE:
        reason_parts.append("image is too blurry")
    if brightness < MIN_BRIGHTNESS:
        reason_parts.append("image is too dark")

    reason = "OK" if is_skin else ("; ".join(reason_parts) or "does not look like skin")
    return SkinGuardResult(
        normalized_image=Image.fromarray(normalized_rgb),
        display_image=display_image,
        is_skin=is_skin,
        skin_ratio=skin_ratio,
        blur_score=blur_score,
        brightness=brightness,
        reason=reason,
    )


def should_abstain(confidence: float, margin: float, entropy: float) -> bool:
    """Reject predictions that look uncertain or out-of-distribution."""
    return (
        confidence < MIN_CONFIDENCE
        or margin < MIN_MARGIN
        or entropy > MAX_ENTROPY
    )
