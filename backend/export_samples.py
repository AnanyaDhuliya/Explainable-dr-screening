from pathlib import Path

import numpy as np
from PIL import Image

DATA = Path(__file__).parent.parent / "data" / "dr-data"
OUT = Path(__file__).parent.parent / "data" / "samples"
OUT.mkdir(exist_ok=True)

X = np.load(DATA / "X_test.npy", mmap_mode="r")
y = np.load(DATA / "y_test.npy")

names = ["0_nodr", "1_mild", "2_moderate", "3_severe", "4_prolif"]
for level in range(5):
    idx = np.where(y == level)[0][:2]          # 2 images per level
    for n, i in enumerate(idx, start=1):
        Image.fromarray(np.array(X[i])).save(OUT / f"{names[level]}_{n}.png")

print("Saved to", OUT)