"""Resume training from the latest checkpoint for additional epochs.

Usage:
  python resume_train.py --add-epochs 10
  python resume_train.py --add-epochs 10 --checkpoint ../artifacts/checkpoints/epoch_10.pth
"""

import argparse
from pathlib import Path
import torch
from torch import nn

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


def find_latest_checkpoint(checkpoints_dir: Path):
    files = sorted(checkpoints_dir.glob('epoch_*.pth'))
    return files[-1] if files else None


def load_checkpoint(path: Path, device):
    return torch.load(path, map_location=device)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--add-epochs', type=int, required=True, help='Number of additional epochs to run')
    parser.add_argument('--checkpoint', type=str, default=None, help='Path to checkpoint to resume from')
    args = parser.parse_args()

    set_seed(42)
    device = get_device()
    print(f"Using device: {device}")

    repo_root = Path(__file__).parent.parent
    data_path = repo_root / 'data' / 'Disease_dataset'
    save_dir = repo_root / 'artifacts'
    checkpoints_dir = save_dir / 'checkpoints'
    checkpoints_dir.mkdir(parents=True, exist_ok=True)

    batch_size = 8
    image_size = 224
    num_classes = 10

    handler = SkinDiseaseDataset(data_path=str(data_path), img_size=image_size, batch_size=batch_size)
    train_subset, val_subset, test_subset, class_names = handler.load_and_split_dataset()
    train_loader, val_loader, test_loader = handler.get_dataloaders(train_subset, val_subset, test_subset)

    # Build model and criterion
    model = build_efficientnet_b0(num_classes=num_classes, freeze_backbone=True).to(device)
    class_weights = torch.tensor([1.0] * num_classes, device=device)
    criterion = nn.CrossEntropyLoss(weight=class_weights)

    # Find checkpoint
    ckpt_path = Path(args.checkpoint) if args.checkpoint else find_latest_checkpoint(checkpoints_dir)
    if ckpt_path is None or not ckpt_path.exists():
        raise FileNotFoundError('No checkpoint found to resume from. Provide --checkpoint or ensure ../artifacts/checkpoints contains epoch files.')

    print(f"Loading checkpoint: {ckpt_path}")
    ckpt = load_checkpoint(ckpt_path, device)
    model.load_state_dict(ckpt['model_state_dict'])
    start_epoch = ckpt.get('epoch', 0) + 1
    stage = ckpt.get('stage', 'finetune' if start_epoch > 5 else 'freeze')

    print(f"Resuming from epoch {start_epoch} (stage: {stage})")

    scaler = torch.cuda.amp.GradScaler() if device.type == 'cuda' else None

    # Setup optimizer depending on stage
    if stage == 'freeze' and start_epoch <= 5:
        optimizer = torch.optim.Adam(filter(lambda p: p.requires_grad, model.parameters()), lr=0.001)
    else:
        # ensure last blocks are unfrozen
        unfreeze_last_blocks(model, num_blocks=2)
        optimizer = torch.optim.Adam(filter(lambda p: p.requires_grad, model.parameters()), lr=0.0001)

    best_model_path = save_dir / 'best_efficientnetb0.pth'
    best_val_acc = ckpt.get('val_accuracy', 0.0)

    epochs_to_run = args.add_epochs
    current = start_epoch

    while epochs_to_run > 0:
        # If we cross from freeze to finetune at epoch 6, adjust optimizer
        if current == 6:
            unfreeze_last_blocks(model, num_blocks=2)
            optimizer = torch.optim.Adam(filter(lambda p: p.requires_grad, model.parameters()), lr=0.0001)

        train_loss, train_acc = train_one_epoch(model, train_loader, criterion, optimizer, device, scaler)
        val_loss, val_acc, _, _ = evaluate(model, val_loader, criterion, device)

        print(
            f"Epoch [{current}] | Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.4f} | Val Loss: {val_loss:.4f} | Val Acc: {val_acc:.4f}"
        )

        # Save epoch checkpoint
        save_checkpoint(
            {
                'model_state_dict': model.state_dict(),
                'class_names': class_names,
                'val_accuracy': val_acc,
                'epoch': current,
                'stage': 'freeze' if current <=5 else 'finetune',
            },
            checkpoints_dir / f'epoch_{current:02d}.pth',
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            save_checkpoint(
                {
                    'model_state_dict': model.state_dict(),
                    'class_names': class_names,
                    'val_accuracy': val_acc,
                    'epoch': current,
                },
                best_model_path,
            )

        current += 1
        epochs_to_run -= 1

    print(f"Resumed training finished. Best val acc: {best_val_acc:.4f}")

    # Final evaluation on test set using best model
    ckpt_final = torch.load(best_model_path, map_location=device)
    model.load_state_dict(ckpt_final['model_state_dict'])
    test_loss, test_acc, y_true, y_pred = evaluate(model, test_loader, criterion, device)
    print(f"Test Loss: {test_loss:.4f} | Test Acc: {test_acc:.4f}")

    cm_path = save_dir / 'confusion_matrix.png'
    plot_confusion_matrix(y_true, y_pred, class_names, cm_path)
    print(f"Confusion matrix saved to: {cm_path}")


if __name__ == '__main__':
    main()
