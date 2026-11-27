import sys
from pathlib import Path

import numpy as np
import torch
from sklearn.metrics import classification_report, confusion_matrix

from model_service import model

DATA_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("../data/dr-data")

X = np.load(DATA_DIR / "X_test.npy", mmap_mode="r")
y = np.load(DATA_DIR / "y_test.npy")
if y.ndim > 1:                      # one-hot labels -> class numbers
    y = y.argmax(axis=1)

xmin, xmax = float(X.min()), float(X.max())
channels_last = X.shape[-1] == 3    # (N, H, W, 3) or (N, 3, H, W)
already_normalized = xmin < -0.01   # ImageNet-normalized values go below 0
print("shape:", X.shape, "| dtype:", X.dtype, "| range:", xmin, "to", xmax)
print("channels last:", channels_last, "| already normalized:", already_normalized)

MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)


def to_input(batch):
    b = torch.from_numpy(np.asarray(batch).astype(np.float32))
    if channels_last:
        b = b.permute(0, 3, 1, 2)   # to (N, 3, H, W)
    if not already_normalized:
        if xmax > 1.5:
            b = b / 255.0           # 0-255 -> 0-1
        b = (b - MEAN) / STD        # same normalization as training
    return b


preds = []
with torch.no_grad():
    for i in range(0, len(X), 32):
        out = model(to_input(X[i:i + 32]))
        preds.extend(out.argmax(dim=1).tolist())
        print(f"{min(i + 32, len(X))}/{len(X)} done")

preds = np.array(preds)
print(f"\nTest accuracy: {(preds == y).mean():.3f}\n")
print(confusion_matrix(y, preds))
print(classification_report(y, preds, digits=3))