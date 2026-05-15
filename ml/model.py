"""Model definition for skin disease classification."""

import torch.nn as nn
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0


def build_efficientnet_b0(num_classes: int, freeze_backbone: bool = True):
    """Build a pretrained EfficientNet-B0 model for transfer learning."""
    weights = EfficientNet_B0_Weights.DEFAULT
    model = efficientnet_b0(weights=weights)

    if freeze_backbone:
        for parameter in model.features.parameters():
            parameter.requires_grad = False

    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, num_classes)
    return model


def unfreeze_last_blocks(model, num_blocks: int = 2):
    """Unfreeze the last EfficientNet feature blocks for fine-tuning."""
    for parameter in model.features.parameters():
        parameter.requires_grad = False

    for block in list(model.features.children())[-num_blocks:]:
        for parameter in block.parameters():
            parameter.requires_grad = True

    for parameter in model.classifier.parameters():
        parameter.requires_grad = True
