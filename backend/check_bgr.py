from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torchvision import models

DATA = Path(__file__).parent.parent / "data" / "dr-data"
X = np.load(DATA / "X_test.npy", mmap_mode="r")
y = np.load(DATA / "y_test.npy")

MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)

m = models.resnet50(weights=None)
m.fc = nn.Linear(m.fc.in_features, 5)
m.load_state_dict(torch.load(Path(__file__).parent / "dr_model.pth", map_location="cpu"))
m.eval()

preds = []
with torch.no_grad():
    for i in range(0, len(X), 32):
        b = torch.from_numpy(np.asarray(X[i:i + 32])[..., ::-1].copy().astype(np.float32))
        b = (b.permute(0, 3, 1, 2) / 255.0 - MEAN) / STD
        preds.extend(m(b).argmax(1).tolist())
print("BGR-flipped accuracy:", (np.array(preds) == y).mean().round(3))