"""
Dataset handling and preprocessing for skin disease classification
"""

import torch
from torchvision import transforms
from torch.utils.data import Dataset, DataLoader, random_split
from torchvision.datasets import ImageFolder


class SkinDiseaseDataset:
    """Handle dataset loading, splitting, and preprocessing"""
    
    def __init__(self, data_path, img_size=224, batch_size=8):
        """
        Initialize dataset handler
        
        Args:
            data_path (str): Path to dataset folder
            img_size (int): Image size for resizing
            batch_size (int): Batch size for dataloaders
        """
        self.data_path = data_path
        self.img_size = img_size
        self.batch_size = batch_size
        self.num_classes = None
        self.class_names = None
        
    def get_transforms(self):
        """
        Create data augmentation transforms
        
        Returns:
            dict: Dictionary with 'train', 'val', 'test' transforms
        """
        # Normalization values for ImageNet pretrained models
        normalize = transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
        
        # Training transforms: augmentation + resize + normalize
        train_transform = transforms.Compose([
            transforms.Resize((self.img_size, self.img_size)),
            transforms.RandomHorizontalFlip(p=0.5),
            transforms.RandomRotation(degrees=15),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
            transforms.ToTensor(),
            normalize
        ])
        
        # Validation & Test transforms: only resize + normalize (no augmentation)
        val_test_transform = transforms.Compose([
            transforms.Resize((self.img_size, self.img_size)),
            transforms.ToTensor(),
            normalize
        ])
        
        return {
            'train': train_transform,
            'val': val_test_transform,
            'test': val_test_transform
        }
    
    def load_and_split_dataset(self):
        """
        Load dataset and split into train/val/test
        
        Returns:
            tuple: (train_dataset, val_dataset, test_dataset, class_names)
        """
        # Load full dataset using ImageFolder
        full_dataset = ImageFolder(root=self.data_path)
        self.class_names = full_dataset.classes
        self.num_classes = len(self.class_names)
        
        print(f"✓ Dataset loaded with {self.num_classes} classes")
        print(f"✓ Total images: {len(full_dataset)}")
        print(f"✓ Classes: {', '.join(self.class_names)}")
        
        # Calculate split sizes
        total_size = len(full_dataset)
        train_size = int(0.7 * total_size)      # 70%
        val_size = int(0.15 * total_size)       # 15%
        test_size = total_size - train_size - val_size  # 15%
        
        # Split dataset
        train_dataset, val_dataset, test_dataset = random_split(
            full_dataset,
            [train_size, val_size, test_size],
            generator=torch.Generator().manual_seed(42)  # For reproducibility
        )
        
        print(f"\n✓ Dataset split:")
        print(f"  - Train: {len(train_dataset)} ({train_size/total_size*100:.1f}%)")
        print(f"  - Val:   {len(val_dataset)} ({val_size/total_size*100:.1f}%)")
        print(f"  - Test:  {len(test_dataset)} ({test_size/total_size*100:.1f}%)")
        
        return train_dataset, val_dataset, test_dataset, self.class_names
    
    def get_dataloaders(self, train_dataset, val_dataset, test_dataset):
        """
        Create DataLoaders with appropriate transforms
        
        Args:
            train_dataset: Training dataset
            val_dataset: Validation dataset
            test_dataset: Test dataset
            
        Returns:
            tuple: (train_loader, val_loader, test_loader)
        """
        transforms_dict = self.get_transforms()
        
        # Create custom dataset wrappers to apply transforms
        train_dataset = TransformDataset(train_dataset, transforms_dict['train'])
        val_dataset = TransformDataset(val_dataset, transforms_dict['val'])
        test_dataset = TransformDataset(test_dataset, transforms_dict['test'])
        
        # Create DataLoaders
        train_loader = DataLoader(
            train_dataset,
            batch_size=self.batch_size,
            shuffle=True,
            num_workers=4,
            pin_memory=True
        )
        
        val_loader = DataLoader(
            val_dataset,
            batch_size=self.batch_size,
            shuffle=False,
            num_workers=4,
            pin_memory=True
        )
        
        test_loader = DataLoader(
            test_dataset,
            batch_size=self.batch_size,
            shuffle=False,
            num_workers=4,
            pin_memory=True
        )
        
        return train_loader, val_loader, test_loader


class TransformDataset(Dataset):
    """Wrapper to apply transforms to dataset splits"""
    
    def __init__(self, dataset, transform=None):
        """
        Args:
            dataset: Original dataset
            transform: Transforms to apply
        """
        self.dataset = dataset
        self.transform = transform
    
    def __len__(self):
        return len(self.dataset)
    
    def __getitem__(self, idx):
        image, label = self.dataset[idx]
        
        if self.transform:
            image = self.transform(image)
        
        return image, label


if __name__ == "__main__":
    # Test dataset loading
    from pathlib import Path
    data_path = str(Path(__file__).parent.parent / "data" / "Disease_dataset")

    dataset_handler = SkinDiseaseDataset(data_path, img_size=224, batch_size=8)
    train_ds, val_ds, test_ds, classes = dataset_handler.load_and_split_dataset()
    train_loader, val_loader, test_loader = dataset_handler.get_dataloaders(
        train_ds, val_ds, test_ds
    )
    
    print("\n✓ DataLoaders created successfully!")
    print(f"Number of batches:")
    print(f"  - Train: {len(train_loader)}")
    print(f"  - Val:   {len(val_loader)}")
    print(f"  - Test:  {len(test_loader)}")
    
    # Test loading a batch
    images, labels = next(iter(train_loader))
    print(f"\n✓ Sample batch:")
    print(f"  - Images shape: {images.shape}")
    print(f"  - Labels shape: {labels.shape}")
