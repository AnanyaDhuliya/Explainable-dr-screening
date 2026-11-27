from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torchvision import models

HERE = Path(__file__).parent
DATA = HERE.parent / "data" / "dr-data"

WEIGHTS = {
    "backend copy": HERE / "dr_model.pth",
    "data copy": DATA / "dr_model.pth",
}

X = np.load(DATA / "X_test.npy", mmap_mode="r")
y = np.load(DATA / "y_test.npy")

MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)


def make_model(path):
    m = models.resnet50(weights=None)
    m.fc = nn.Linear(m.fc.in_features, 5)
    m.load_state_dict(torch.load(path, map_location="cpu"))
    return m.eval()


def prep(batch, mode):
    b = torch.from_numpy(np.asarray(batch).astype(np.float32))
    b = b.permute(0, 3, 1, 2) / 255.0
    if mode == "imagenet":
        b = (b - MEAN) / STD
    return b


for name, path in WEIGHTS.items():
    model = make_model(path)
    for mode in ["imagenet", "0-1 only"]:
        preds = []
        with torch.no_grad():
            for i in range(0, len(X), 32):
                preds.extend(model(prep(X[i:i + 32], mode)).argmax(1).tolist())
        acc = (np.array(preds) == y).mean()
        print(f"{name} | normalization: {mode} | accuracy: {acc:.3f}")