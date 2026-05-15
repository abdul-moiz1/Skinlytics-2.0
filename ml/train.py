"""Main training script for skin disease classification."""

from pathlib import Path

import torch
from torch import nn
from torch.utils.tensorboard import SummaryWriter
import pandas as pd

from dataset import SkinDiseaseDataset
from model import build_efficientnet_b0, unfreeze_last_blocks
from utils import (
    evaluate,
    get_device,
    plot_confusion_matrix,
    save_checkpoint,
    set_seed,
    train_one_epoch,
)


def get_class_weights(train_subset, num_classes):
    """Compute class weights to reduce the effect of imbalance."""
    targets = train_subset.dataset.targets
    indices = train_subset.indices
    class_counts = torch.zeros(num_classes, dtype=torch.float)

    for index in indices:
        class_counts[targets[index]] += 1

    class_counts = torch.clamp(class_counts, min=1.0)
    weights = class_counts.sum() / (num_classes * class_counts)
    return weights


def main():
    set_seed(42)
    device = get_device()
    print(f"Using device: {device}")

    repo_root = Path(__file__).parent.parent
    data_path = repo_root / "data" / "Disease_dataset"
    save_dir = repo_root / "artifacts"
    checkpoints_dir = save_dir / "checkpoints"
    logs_dir = Path(__file__).parent / "runs"
    save_dir.mkdir(parents=True, exist_ok=True)
    checkpoints_dir.mkdir(parents=True, exist_ok=True)
    logs_dir.mkdir(parents=True, exist_ok=True)

    batch_size = 8
    num_epochs = 10
    image_size = 224
    num_classes = 10

    dataset_handler = SkinDiseaseDataset(data_path=str(data_path), img_size=image_size, batch_size=batch_size)
    train_subset, val_subset, test_subset, class_names = dataset_handler.load_and_split_dataset()
    train_loader, val_loader, test_loader = dataset_handler.get_dataloaders(train_subset, val_subset, test_subset)

    model = build_efficientnet_b0(num_classes=num_classes, freeze_backbone=True).to(device)

    class_weights = get_class_weights(train_subset, num_classes).to(device)
    criterion = nn.CrossEntropyLoss(weight=class_weights)

    scaler = torch.cuda.amp.GradScaler() if device.type == "cuda" else None
    writer = SummaryWriter(log_dir=str(logs_dir))

    best_val_acc = 0.0
    best_model_path = save_dir / "best_efficientnetb0.pth"
    history = []

    # Stage 1: train classifier head only
    optimizer = torch.optim.Adam(filter(lambda p: p.requires_grad, model.parameters()), lr=0.001)

    for epoch in range(1, 6):
        train_loss, train_acc = train_one_epoch(model, train_loader, criterion, optimizer, device, scaler)
        val_loss, val_acc, _, _ = evaluate(model, val_loader, criterion, device)

        print(
            f"Epoch [{epoch}/{num_epochs}] | "
            f"Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.4f} | "
            f"Val Loss: {val_loss:.4f} | Val Acc: {val_acc:.4f}"
        )

        history.append(
            {
                "epoch": epoch,
                "stage": "freeze",
                "train_loss": train_loss,
                "train_acc": train_acc,
                "val_loss": val_loss,
                "val_acc": val_acc,
            }
        )
        writer.add_scalar("Loss/train", train_loss, epoch)
        writer.add_scalar("Loss/val", val_loss, epoch)
        writer.add_scalar("Accuracy/train", train_acc, epoch)
        writer.add_scalar("Accuracy/val", val_acc, epoch)

        torch.save(
            {
                "model_state_dict": model.state_dict(),
                "class_names": class_names,
                "val_accuracy": val_acc,
                "epoch": epoch,
                "stage": "freeze",
            },
            checkpoints_dir / f"epoch_{epoch:02d}.pth",
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            save_checkpoint(
                {
                    "model_state_dict": model.state_dict(),
                    "class_names": class_names,
                    "val_accuracy": val_acc,
                    "epoch": epoch,
                },
                best_model_path,
            )

    # Stage 2: fine-tune last blocks
    unfreeze_last_blocks(model, num_blocks=2)
    optimizer = torch.optim.Adam(filter(lambda p: p.requires_grad, model.parameters()), lr=0.0001)

    for epoch in range(6, num_epochs + 1):
        train_loss, train_acc = train_one_epoch(model, train_loader, criterion, optimizer, device, scaler)
        val_loss, val_acc, _, _ = evaluate(model, val_loader, criterion, device)

        print(
            f"Epoch [{epoch}/{num_epochs}] | "
            f"Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.4f} | "
            f"Val Loss: {val_loss:.4f} | Val Acc: {val_acc:.4f}"
        )

        history.append(
            {
                "epoch": epoch,
                "stage": "finetune",
                "train_loss": train_loss,
                "train_acc": train_acc,
                "val_loss": val_loss,
                "val_acc": val_acc,
            }
        )
        writer.add_scalar("Loss/train", train_loss, epoch)
        writer.add_scalar("Loss/val", val_loss, epoch)
        writer.add_scalar("Accuracy/train", train_acc, epoch)
        writer.add_scalar("Accuracy/val", val_acc, epoch)

        torch.save(
            {
                "model_state_dict": model.state_dict(),
                "class_names": class_names,
                "val_accuracy": val_acc,
                "epoch": epoch,
                "stage": "finetune",
            },
            checkpoints_dir / f"epoch_{epoch:02d}.pth",
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            save_checkpoint(
                {
                    "model_state_dict": model.state_dict(),
                    "class_names": class_names,
                    "val_accuracy": val_acc,
                    "epoch": epoch,
                },
                best_model_path,
            )

    print(f"Best validation accuracy: {best_val_acc:.4f}")
    print(f"Best model saved to: {best_model_path}")

    history_path = save_dir / "training_history.csv"
    pd.DataFrame(history).to_csv(history_path, index=False)
    print(f"Training history saved to: {history_path}")

    writer.close()

    # Load the best model for final test evaluation
    checkpoint = torch.load(best_model_path, map_location=device)
    model.load_state_dict(checkpoint["model_state_dict"])

    test_loss, test_acc, y_true, y_pred = evaluate(model, test_loader, criterion, device)
    print(f"Test Loss: {test_loss:.4f}")
    print(f"Test Accuracy: {test_acc:.4f}")

    cm_path = save_dir / "confusion_matrix.png"
    plot_confusion_matrix(y_true, y_pred, class_names, cm_path)
    print(f"Confusion matrix saved to: {cm_path}")


if __name__ == "__main__":
    main()
