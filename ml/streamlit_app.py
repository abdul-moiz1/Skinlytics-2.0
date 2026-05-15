"""Streamlit app for skin disease image classification.

Standalone reference UI. The production React/FastAPI stack ports this same
guard into `api/app/ml/skin_guard.py`.
"""

import json
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torchvision import transforms
from torchvision.models import efficientnet_b0
import streamlit as st
import re


PROJECT_ROOT = Path(__file__).parent
REPO_ROOT = PROJECT_ROOT.parent
MODEL_PATH = REPO_ROOT / "artifacts" / "best_efficientnetb0.pth"
TREATMENT_PATH = PROJECT_ROOT / "treatments.json"
MIN_CONFIDENCE = 70.0
MIN_MARGIN = 12.0
MAX_ENTROPY = 1.7
MIN_SKIN_RATIO = 0.10
MIN_CENTER_SKIN_RATIO = 0.12
MIN_SKIN_COMPONENTS = 1
MAX_SKIN_COMPONENTS = 6
MAX_EDGE_DENSITY = 0.14
MIN_TEXTURE_SCORE = 18.0
MAX_SATURATION_MEAN = 140.0
MIN_BLUR_SCORE = 45.0
MIN_BRIGHTNESS = 35.0


def build_model(num_classes: int) -> torch.nn.Module:
    """Build model architecture matching the trained checkpoint."""
    model = efficientnet_b0(weights=None)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, num_classes)
    return model


@st.cache_resource
def load_model_and_classes():
    """Load checkpoint and return model + class names."""
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model checkpoint not found at {MODEL_PATH}. Please train first."
        )

    device = torch.device("cpu")  # CPU-only mode
    checkpoint = torch.load(MODEL_PATH, map_location=device, weights_only=False)
    class_names = checkpoint["class_names"]

    model = build_model(num_classes=len(class_names)).to(device)
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    return model, class_names, device


def clean_class_name(name: str) -> str:
    """Remove leading indices and trailing counts from folder names to create a clean display name."""
    # Remove leading numeric indices like '1.' or '10 '
    name = re.sub(r'^\s*\d+[\.)\-\s]*', '', name)
    # Remove trailing numeric counts like ' 1677' or ' 15.75k'
    name = re.sub(r'\s+\d+[\d\.kK]*$', '', name)
    # Strip stray punctuation
    name = name.strip().strip('-').strip()
    return name


def get_class_counts(class_names):
    """Count images under each class folder inside Disease_dataset and return human-readable counts."""
    dataset_dir = REPO_ROOT / "data" / "Disease_dataset"
    counts = {}
    for cls in class_names:
        folder = dataset_dir / cls
        if not folder.exists() or not folder.is_dir():
            counts[cls] = 0
            continue
        n = 0
        for ext in ("*.jpg", "*.jpeg", "*.png", "*.bmp", "*.webp", "*.tif", "*.tiff"):
            n += len(list(folder.glob(ext)))
        counts[cls] = n
    return counts


def format_count(n: int) -> str:
    if n >= 1000:
        return f"{n/1000:.1f}k"
    return str(n)


@st.cache_data
def load_treatments():
    """Load treatment text and summaries from JSON."""
    if not TREATMENT_PATH.exists():
        raise FileNotFoundError(f"Treatment file not found at {TREATMENT_PATH}")

    with open(TREATMENT_PATH, "r", encoding="utf-8") as file:
        return json.load(file)


def class_to_treatment_key(predicted_label: str) -> str:
    """Map dataset class label text to treatment dictionary key."""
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


def get_transform():
    """Image transform for inference."""
    return transforms.Compose(
        [
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )


def analyze_image_with_opencv(image: Image.Image) -> tuple[Image.Image, bool, float, float, float, str]:
    """Detect skin coverage and quality, then lightly normalize the image for inference."""
    rgb_image = image.convert("RGB")
    rgb_array = np.array(rgb_image)

    if rgb_array.size == 0:
        return rgb_image, False, 0.0, 0.0, 0.0, "Empty image"

    resized = cv2.resize(rgb_array, (224, 224), interpolation=cv2.INTER_AREA)

    ycrcb = cv2.cvtColor(resized, cv2.COLOR_RGB2YCrCb)
    skin_mask = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127))
    skin_ratio = float(cv2.countNonZero(skin_mask)) / float(skin_mask.size)

    h, w = skin_mask.shape[:2]
    center_mask = skin_mask[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)]
    center_skin_ratio = float(cv2.countNonZero(center_mask)) / float(center_mask.size) if center_mask.size else 0.0

    cleaned_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cleaned_mask = cv2.morphologyEx(cleaned_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(cleaned_mask, connectivity=8)
    component_areas = [int(stats[i, cv2.CC_STAT_AREA]) for i in range(1, num_labels)]
    skin_components = len(component_areas)
    largest_component_ratio = (max(component_areas) / float(cleaned_mask.size)) if component_areas else 0.0

    grayscale = cv2.cvtColor(resized, cv2.COLOR_RGB2GRAY)
    blur_score = float(cv2.Laplacian(grayscale, cv2.CV_64F).var())
    brightness = float(np.mean(grayscale))
    edges = cv2.Canny(grayscale, 80, 160)
    edge_density = float(cv2.countNonZero(edges)) / float(edges.size)
    texture_score = float(cv2.Sobel(grayscale, cv2.CV_64F, 1, 0, ksize=3).var() + cv2.Sobel(grayscale, cv2.CV_64F, 0, 1, ksize=3).var())

    hsv = cv2.cvtColor(resized, cv2.COLOR_RGB2HSV)
    saturation_mean = float(np.mean(hsv[:, :, 1]))

    lab = cv2.cvtColor(resized, cv2.COLOR_RGB2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_channel = clahe.apply(l_channel)
    normalized_lab = cv2.merge((l_channel, a_channel, b_channel))
    normalized_rgb = cv2.cvtColor(normalized_lab, cv2.COLOR_LAB2RGB)
    normalized_rgb = cv2.bilateralFilter(normalized_rgb, d=5, sigmaColor=50, sigmaSpace=50)

    likely_product = (
        edge_density > MAX_EDGE_DENSITY
        and texture_score > MIN_TEXTURE_SCORE
        and saturation_mean > MAX_SATURATION_MEAN
        and skin_ratio < 0.45
    )
    fragmented_skin = skin_components > MAX_SKIN_COMPONENTS or (skin_components >= MIN_SKIN_COMPONENTS and largest_component_ratio < 0.18)

    is_skin = (
        skin_ratio >= MIN_SKIN_RATIO
        and center_skin_ratio >= MIN_CENTER_SKIN_RATIO
        and blur_score >= MIN_BLUR_SCORE
        and brightness >= MIN_BRIGHTNESS
        and not likely_product
        and not fragmented_skin
    )

    reason_parts = []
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

    reason = "OK" if is_skin else "; ".join(reason_parts) or "does not look like skin"
    return Image.fromarray(normalized_rgb), is_skin, skin_ratio, blur_score, brightness, reason


def predict(image: Image.Image, model, class_names, device):
    """Run inference and return the top prediction plus uncertainty signals."""
    transform = get_transform()
    image_tensor = transform(image.convert("RGB")).unsqueeze(0).to(device)

    with torch.no_grad():
        logits = model(image_tensor)
        probabilities = torch.softmax(logits, dim=1).squeeze(0)
        top_probs, top_indices = torch.topk(probabilities, k=min(3, probabilities.numel()))

    top_prob = top_probs[0]
    top_idx = top_indices[0]
    second_prob = top_probs[1] if top_probs.numel() > 1 else torch.tensor(0.0, device=probabilities.device)
    confidence = top_prob.item() * 100.0
    margin = (top_prob - second_prob).item() * 100.0
    entropy = -(probabilities * torch.log(probabilities.clamp_min(1e-8))).sum().item()

    top_prediction = class_names[top_idx.item()]

    return top_prediction, confidence, margin, entropy, probabilities


def format_quality_message(skin_ratio: float, blur_score: float, brightness: float) -> str:
    return (
        f"Estimated skin coverage: {skin_ratio * 100.0:.1f}% | "
        f"Sharpness: {blur_score:.1f} | "
        f"Brightness: {brightness:.1f}"
    )


def should_abstain(confidence: float, margin: float, entropy: float) -> bool:
    """Reject predictions that look uncertain or out-of-distribution."""
    return (
        confidence < MIN_CONFIDENCE
        or margin < MIN_MARGIN
        or entropy > MAX_ENTROPY
    )


def main():
    st.set_page_config(page_title="Skin Disease Classifier", page_icon="🩺", layout="centered")

    st.title("Skin Disease Classifier")
    st.write("Upload a skin image to predict the most likely disease class.")

    try:
        model, class_names, device = load_model_and_classes()
        treatments = load_treatments()
        class_counts = get_class_counts(class_names)
        cleaned_names = {cn: clean_class_name(cn) for cn in class_names}
    except Exception as error:
        st.error(str(error))
        return

    st.info("Running on: CPU (inference only)")
    st.caption(f"Loaded classes: {len(class_names)}")

    uploaded_file = st.file_uploader(
        "Choose an image",
        type=["jpg", "jpeg", "png", "bmp", "webp"],
        help="Upload a clear skin lesion image for prediction.",
    )

    if uploaded_file is not None:
        image = Image.open(uploaded_file)
        st.image(image, caption="Uploaded Image", use_container_width=True)

        processed_image, is_skin, skin_ratio, blur_score, brightness, reason = analyze_image_with_opencv(image)
        st.caption(format_quality_message(skin_ratio, blur_score, brightness))

        if st.button("Predict", type="primary"):
            if not is_skin:
                st.error("This does not look like a skin image.")
                st.info(f"Rejected because: {reason}")
                st.info("Please upload a clear close-up skin lesion image, not a skin-care product or packaging photo.")
                return

            with st.spinner("Analyzing image..."):
                prediction, confidence, margin, entropy, probabilities = predict(processed_image, model, class_names, device)

            display_name = cleaned_names.get(prediction, prediction)

            st.metric("Confidence", f"{confidence:.2f}%")
            st.caption(f"Top-1 margin: {margin:.2f}% | Entropy: {entropy:.2f}")

            top3_probs, top3_indices = torch.topk(probabilities, k=min(3, probabilities.numel()))
            st.write("Top predictions:")
            for rank, (prob, idx) in enumerate(zip(top3_probs, top3_indices), start=1):
                label = cleaned_names.get(class_names[idx.item()], class_names[idx.item()])
                st.write(f"{rank}. {label} - {prob.item() * 100.0:.2f}%")

            if should_abstain(confidence, margin, entropy):
                st.warning("The model is uncertain about this image.")
                st.info(
                    "This classifier was trained on skin disease images only, so random or non-skin images can still get overconfident predictions. Try a clearer close-up skin photo, or retrain with normal / non-skin examples to improve rejection."
                )
            else:
                st.success(f"Predicted Disease: {display_name}")

                treatment_key = class_to_treatment_key(prediction)
                treatment_info = treatments.get(treatment_key, treatments["default"])

                st.subheader("Suggested Treatment")
                st.write(treatment_info["treatment"])

                st.subheader("Summary")
                for line in treatment_info["summary"]:
                    st.write(f"- {line}")


if __name__ == "__main__":
    main()
