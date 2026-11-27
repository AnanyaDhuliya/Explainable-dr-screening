import base64
import io
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

MODEL_PATH = Path(__file__).parent / "dr_model.pth"
LABELS = ["No DR", "Mild", "Moderate", "Severe", "Proliferative"]
device = torch.device("cpu")

_to_tensor = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


def load_model():
    model = models.resnet50(weights=None)
    model.fc = nn.Linear(model.fc.in_features, 5)
    state = torch.load(MODEL_PATH, map_location=device)
    model.load_state_dict(state)
    model.eval()
    return model


model = load_model()  # runs once, when the server starts

# Grad-CAM needs the output of the last convolution block (layer4).
# This hook saves it every time the model runs.
_store = {}
model.layer4.register_forward_hook(lambda module, inp, out: _store.__setitem__("act", out))


def _resize(img: Image.Image) -> Image.Image:
    # Same resize as the training arrays
    return img.convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)


def preprocess(img: Image.Image) -> torch.Tensor:
    return _to_tensor(_resize(img)).unsqueeze(0)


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


def _jet(v):
    # turns values 0..1 into blue -> green -> yellow -> red
    r = np.clip(1.5 - np.abs(4 * v - 3), 0, 1)
    g = np.clip(1.5 - np.abs(4 * v - 2), 0, 1)
    b = np.clip(1.5 - np.abs(4 * v - 1), 0, 1)
    return np.stack([r, g, b], axis=-1)


def predict_with_heatmap(img: Image.Image) -> dict:
    small = _resize(img)
    x = _to_tensor(small).unsqueeze(0)

    out = model(x)  # gradients stay ON here (needed for Grad-CAM)
    probs = torch.softmax(out, dim=1)[0].detach()
    pred = int(probs.argmax())

    # Grad-CAM: how much does each feature map push the predicted class?
    act = _store["act"]
    grad = torch.autograd.grad(out[0, pred], act)[0]
    weights = grad[0].mean(dim=(1, 2))
    cam = torch.relu((weights[:, None, None] * act[0].detach()).sum(dim=0))
    cam = cam / (cam.max() + 1e-8)

    # Enlarge to 224 x 224, color it, and blend it over the image
    cam_img = Image.fromarray((cam.numpy() * 255).astype(np.uint8))
    cam_img = cam_img.resize((224, 224), Image.Resampling.BILINEAR)
    heat = _jet(np.asarray(cam_img, dtype=np.float32) / 255.0) * 255
    base = np.asarray(small, dtype=np.float32)
    blend = (0.55 * base + 0.45 * heat).astype(np.uint8)

    buf = io.BytesIO()
    Image.fromarray(blend).save(buf, format="PNG")
    heatmap = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

    return {
        "prediction": pred,
        "label": LABELS[pred],
        "confidence": round(float(probs[pred]), 4),
        "probabilities": [round(float(p), 4) for p in probs],
        "heatmap": heatmap,
    }