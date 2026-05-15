"""Re-evaluate best_efficientnetb0.pth on the deterministic test split.

Also rewrites ../artifacts/test_metrics.json with the freshly computed numbers.
"""

import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import torch
import torch.nn as nn
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    f1_score,
    precision_score,
    recall_score,
)
from torch.utils.data import DataLoader, random_split
from torchvision import transforms
from torchvision.datasets import ImageFolder
from torchvision.models import efficientnet_b0

from dataset import TransformDataset

DATASET_PATH = r"A:\IMG_CLASSES"
CHECKPOINT_PATH = Path(__file__).parent.parent / "artifacts" / "best_efficientnetb0.pth"
METRICS_PATH = Path(__file__).parent.parent / "artifacts" / "test_metrics.json"
BATCH_SIZE = 32
IMG_SIZE = 224


def main():
    device = torch.device("cpu")

    val_transform = transforms.Compose(
        [
            transforms.Resize((IMG_SIZE, IMG_SIZE)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )

    full = ImageFolder(root=DATASET_PATH)
    print(f"Dataset: {len(full)} images, {len(full.classes)} classes")

    total = len(full)
    train_size = int(0.7 * total)
    val_size = int(0.15 * total)
    test_size = total - train_size - val_size

    _, _, test_ds = random_split(
        full,
        [train_size, val_size, test_size],
        generator=torch.Generator().manual_seed(42),
    )
    test_ds = TransformDataset(test_ds, val_transform)
    print(f"Test split: {len(test_ds)} images (seed=42)")

    loader = DataLoader(test_ds, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)

    ckpt = torch.load(CHECKPOINT_PATH, map_location=device, weights_only=False)
    model = efficientnet_b0(weights=None)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, len(ckpt["class_names"]))
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval().to(device)
    print(f"Loaded checkpoint: epoch={ckpt['epoch']}, claimed val_acc={ckpt['val_accuracy']:.4f}")

    criterion = nn.CrossEntropyLoss()
    all_y = []
    all_pred = []
    loss_sum = 0.0
    seen = 0

    t0 = time.time()
    with torch.no_grad():
        for i, (x, y) in enumerate(loader):
            x, y = x.to(device), y.to(device)
            logits = model(x)
            loss_sum += criterion(logits, y).item() * y.size(0)
            preds = logits.argmax(dim=1)
            all_y.extend(y.cpu().tolist())
            all_pred.extend(preds.cpu().tolist())
            seen += y.size(0)

            if (i + 1) % 5 == 0 or (i + 1) == len(loader):
                elapsed = time.time() - t0
                running_acc = sum(int(a == b) for a, b in zip(all_y, all_pred)) / seen
                rate = seen / max(elapsed, 1e-6)
                eta = (len(test_ds) - seen) / max(rate, 1e-6)
                print(
                    f"  batch {i + 1:>4}/{len(loader)}  "
                    f"running_acc={running_acc:.4f}  "
                    f"elapsed={elapsed:.0f}s  eta={eta:.0f}s"
                )

    test_loss = loss_sum / seen
    metrics = {
        "test_loss": round(test_loss, 4),
        "test_accuracy": round(accuracy_score(all_y, all_pred), 4),
        "balanced_accuracy": round(balanced_accuracy_score(all_y, all_pred), 4),
        "precision_macro": round(precision_score(all_y, all_pred, average="macro", zero_division=0), 4),
        "recall_macro": round(recall_score(all_y, all_pred, average="macro", zero_division=0), 4),
        "f1_macro": round(f1_score(all_y, all_pred, average="macro", zero_division=0), 4),
        "precision_weighted": round(precision_score(all_y, all_pred, average="weighted", zero_division=0), 4),
        "recall_weighted": round(recall_score(all_y, all_pred, average="weighted", zero_division=0), 4),
        "f1_weighted": round(f1_score(all_y, all_pred, average="weighted", zero_division=0), 4),
    }

    print()
    print("Final metrics:")
    for k, v in metrics.items():
        print(f"  {k}: {v}")
    print()

    print("Per-class accuracy:")
    for c, name in enumerate(ckpt["class_names"]):
        idxs = [j for j, t in enumerate(all_y) if t == c]
        if not idxs:
            continue
        n_correct = sum(1 for j in idxs if all_pred[j] == c)
        print(f"  [{c}] {n_correct / len(idxs):.3f}  ({n_correct}/{len(idxs)})  {name}")

    METRICS_PATH.write_text(json.dumps(metrics, indent=2))
    print()
    print(f"Wrote {METRICS_PATH}")


if __name__ == "__main__":
    main()
