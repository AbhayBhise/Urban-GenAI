import torch.nn as nn
import torchvision.models as models


class UrbanClassifier(nn.Module):
    """ResNet18 fine-tuned for 30-class AID aerial scene classification.

    This is a CNN, not a transformer — it is kept because automated land-use /
    zoning classification is genuinely useful project work. The transformer-based
    generative model is implemented separately in models/gpt.py (MiniGPT).
    """

    def __init__(self, num_classes=30, pretrained: bool = True):
        super().__init__()
        self.model = models.resnet18(weights='IMAGENET1K_V1' if pretrained else None)
        self.model.fc = nn.Linear(512, num_classes)

    def set_backbone_trainable(self, trainable: bool):
        for name, p in self.model.named_parameters():
            if not name.startswith('fc.'):
                p.requires_grad = trainable

    def forward(self, x):
        return self.model(x)
