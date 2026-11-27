from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

from quality import THRESHOLDS, check_quality, measure

DATA = Path(__file__).parent.parent / "data" / "dr-data"
X = np.load(DATA / "X_test.npy", mmap_mode="r")
imgs = [Image.fromarray(np.array(X[i])) for i in range(len(X))]

rows = [measure(im) for im in imgs]
col = lambda k: np.array([r[k] for r in rows])

print("Measured on", len(imgs), "test images (2nd / 50th / 98th percentile)")
for k in ["fg_frac", "brightness", "blur", "red_ratio", "corner"]:
    lo, mid, hi = np.percentile(col(k), [2, 50, 98])
    print(f"  {k:11s} {lo:8.2f} {mid:8.2f} {hi:8.2f}")

print("\nSuggested THRESHOLDS (copy into quality.py):")
print(f'    "min_fg": {np.percentile(col("fg_frac"), 2):.2f},')
print(f'    "min_bright": {np.percentile(col("brightness"), 2):.1f},')
print(f'    "max_bright": {np.percentile(col("brightness"), 98):.1f},')
print(f'    "min_blur": {np.percentile(col("blur"), 2):.1f},')
print(f'    "min_red_ratio": {np.percentile(col("red_ratio"), 2):.2f},')
print(f'    "max_corner": {np.percentile(col("corner"), 98):.1f},')

print("\nUsing the thresholds currently in quality.py:", THRESHOLDS)
rejected = sum(check_quality(im)["problem"] is not None for im in imgs)
print(f"Real test images rejected: {rejected}/{len(imgs)} ({100 * rejected / len(imgs):.1f}%)")

# Artificially damaged copies of the first 50 images
sample = imgs[:50]
tests = {
    "blur mild (radius 2)": lambda im: im.filter(ImageFilter.GaussianBlur(2)),
    "blur strong (radius 5)": lambda im: im.filter(ImageFilter.GaussianBlur(5)),
    "too dark": lambda im: ImageEnhance.Brightness(im).enhance(0.15),
    "too bright": lambda im: ImageEnhance.Brightness(im).enhance(3.0),
}
print("\nDamaged images caught (should be high):")
for name, fn in tests.items():
    caught = sum(check_quality(fn(im))["problem"] is not None for im in sample)
    print(f"  {name:24s} {caught}/{len(sample)}")

rng = np.random.default_rng(0)
fakes = {
    "all black": np.zeros((224, 224, 3), np.uint8),
    "all white": np.full((224, 224, 3), 255, np.uint8),
    "random noise": rng.integers(0, 255, (224, 224, 3), dtype=np.uint8),
    "random colors": np.asarray(
        Image.fromarray(rng.integers(0, 255, (6, 6, 3), dtype=np.uint8)).resize((224, 224), Image.BICUBIC)),
}
print("\nNon-retina test images:")
for name, arr in fakes.items():
    print(f"  {name:14s} ->", check_quality(Image.fromarray(arr))["problem"])
    from collections import Counter

y = np.load(DATA / "y_test.npy")
reasons = [check_quality(im)["problem"] for im in imgs]
print("\nWhy real images were rejected:", dict(Counter(r for r in reasons if r)))
print("Rejected per true level:")
for level in range(5):
    idx = np.where(y == level)[0]
    rej = sum(reasons[i] is not None for i in idx)
    print(f"  level {level}: {rej}/{len(idx)}")