import base64
import io
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from PIL import Image, ImageDraw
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

# Grad-CAM needs the output of the last convolution block (layer4)
_store = {}
model.layer4.register_forward_hook(lambda module, inp, out: _store.__setitem__("act", out))


def _resize(img: Image.Image) -> Image.Image:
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
    r = np.clip(1.5 - np.abs(4 * v - 3), 0, 1)
    g = np.clip(1.5 - np.abs(4 * v - 2), 0, 1)
    b = np.clip(1.5 - np.abs(4 * v - 1), 0, 1)
    return np.stack([r, g, b], axis=-1)


def _data_url(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def _region_name(x, y):
    # splits the 224 x 224 picture into a 3 x 3 grid
    row = ["top", "middle", "bottom"][min(y // 75, 2)]
    col = ["left", "center", "right"][min(x // 75, 2)]
    if row == "middle" and col == "center":
        return "center"
    if row == "middle":
        return f"middle_{col}"
    if col == "center":
        return row
    return f"{row}_{col}"


def predict_with_heatmap(img: Image.Image) -> dict:
    small = _resize(img)
    x = _to_tensor(small).unsqueeze(0)

    out = model(x)  # gradients stay ON here (needed for Grad-CAM)
    probs = torch.softmax(out, dim=1)[0].detach()
    pred = int(probs.argmax())

    act = _store["act"]
    grad = torch.autograd.grad(out[0, pred], act)[0]
    weights = grad[0].mean(dim=(1, 2))
    cam = torch.relu((weights[:, None, None] * act[0].detach()).sum(dim=0))
    cam = cam / (cam.max() + 1e-8)

    cam_img = Image.fromarray((cam.numpy() * 255).astype(np.uint8))
    cam_img = cam_img.resize((224, 224), Image.Resampling.BILINEAR)
    c = np.asarray(cam_img, dtype=np.float32) / 255.0

    heat = _jet(c) * 255
    base = np.asarray(small, dtype=np.float32)
    blend = (0.55 * base + 0.45 * heat).astype(np.uint8)

    # --- Evidence for the explanation panel and the report ---
    gray = np.asarray(small.convert("L"), dtype=np.float32)
    retina = gray > 25                                   # not the black background
    hot_share = float(((c > 0.5) & retina).sum() / max(int(retina.sum()), 1))

    py, px = np.unravel_index(int(c.argmax()), c.shape)  # most-watched point
    half = 40
    x0 = int(max(0, min(224 - 2 * half, px - half)))
    y0 = int(max(0, min(224 - 2 * half, py - half)))
    x1, y1 = x0 + 2 * half, y0 + 2 * half

    zoom = small.crop((x0, y0, x1, y1)).resize((320, 320), Image.Resampling.LANCZOS)
    zoom_heat = Image.fromarray(blend).crop((x0, y0, x1, y1)).resize(
        (320, 320), Image.Resampling.LANCZOS
    )

    boxed = small.resize((448, 448), Image.Resampling.LANCZOS)
    ImageDraw.Draw(boxed).rectangle(
        (x0 * 2, y0 * 2, x1 * 2, y1 * 2), outline=(20, 184, 166), width=4
    )

    return {
        "prediction": pred,
        "label": LABELS[pred],
        "confidence": round(float(probs[pred]), 4),
        "probabilities": [round(float(p), 4) for p in probs],
        "heatmap": _data_url(Image.fromarray(blend)),
        "focus_box": _data_url(boxed),
        "focus_zoom": _data_url(zoom),
        "focus_zoom_heat": _data_url(zoom_heat),
        "focus_region": _region_name(int(px), int(py)),
        "hot_share": round(hot_share, 3),
    }