from pathlib import Path

import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

MODEL_PATH = Path(__file__).parent / "dr_model.pth"
LABELS = ["No DR", "Mild", "Moderate", "Severe", "Proliferative"]
device = torch.device("cpu")

# Exactly the same normalization as in training (ImageNet values)
_to_tensor = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


def load_model():
    model = models.resnet50(weights=None)           # same shape as in training
    model.fc = nn.Linear(model.fc.in_features, 5)   # 5 DR categories
    state = torch.load(MODEL_PATH, map_location=device)
    model.load_state_dict(state)
    model.eval()                                    # switch off training behavior
    return model


model = load_model()  # runs once, when the server starts


def preprocess(img: Image.Image) -> torch.Tensor:
    # Training used 224 x 224 RGB images, so we must do the same
    img = img.convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
    return _to_tensor(img).unsqueeze(0)             # add a batch dimension     


def predict(img: Image.Image) -> dict:
    x = preprocess(img)
    with torch.no_grad():
        probs = torch.softmax(model(x), dim=1)[0]
    pred = int(probs.argmax())
    return {
        "prediction": pred,
        "label": LABELS[pred],
        "confidence": round(float(probs[pred]), 4),
        "probabilities": [round(float(p), 4) for p in probs],
    }