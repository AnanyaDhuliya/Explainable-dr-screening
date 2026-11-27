import numpy as np
from PIL import Image

# Starting values. We will replace them after running calibrate_quality.py
THRESHOLDS = {
    "min_fg": 0.40,
    "min_bright": 35.0,
    "max_bright": 160.0,
    "min_blur": 8.0,
    "min_red_ratio": 1.05,
    "max_corner": 30.0,
}
MESSAGES = {
    "too_dark": "The image is too dark. Please retake it in better light.",
    "too_bright": "The image is overexposed. Please retake it with less light.",
    "blurry": "The image is blurry. Please focus the camera and retake it.",
    "not_retinal": "This does not look like a retinal photograph. Please upload a fundus image.",
}


def _erode(mask, n=3):
    # shrinks the mask so the edge of the retina circle is not counted as sharpness
    for _ in range(n):
        m = mask.copy()
        m[1:, :] &= mask[:-1, :]
        m[:-1, :] &= mask[1:, :]
        m[:, 1:] &= mask[:, :-1]
        m[:, :-1] &= mask[:, 1:]
        mask = m
    return mask


def measure(img: Image.Image) -> dict:
    # Always measured at 224 x 224, so uploads of any size are comparable
    small = img.convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
    arr = np.asarray(small, dtype=np.float32)
    gray = arr @ np.array([0.299, 0.587, 0.114], dtype=np.float32)

    mask = gray > 25                      # pixels that are not black background
    fg_frac = float(mask.mean())
    corners = np.concatenate([
        gray[:16, :16].ravel(), gray[:16, -16:].ravel(),
        gray[-16:, :16].ravel(), gray[-16:, -16:].ravel(),
    ])
    corner = float(corners.mean())

    if mask.sum() < 200:                  # almost completely black
        return {"fg_frac": fg_frac, "brightness": 0.0, "blur": 0.0,
                "red_ratio": 0.0, "corner": corner}

    brightness = float(gray[mask].mean())
    red_ratio = float(arr[..., 0][mask].mean() / (arr[..., 1][mask].mean() + 1))

    # Sharpness: variance of the Laplacian (second derivative) inside the retina
    lap = (gray[:-2, 1:-1] + gray[2:, 1:-1] + gray[1:-1, :-2]
           + gray[1:-1, 2:] - 4 * gray[1:-1, 1:-1])
    inner = _erode(mask, 3)[1:-1, 1:-1]
    blur = float(lap[inner].var()) if inner.sum() > 200 else 0.0

    return {"fg_frac": fg_frac, "brightness": brightness, "blur": blur,
            "red_ratio": red_ratio, "corner": corner}


def check_quality(img: Image.Image) -> dict:
    m = measure(img)
    t = THRESHOLDS
    problem = None
    if m["fg_frac"] < t["min_fg"] or m["brightness"] < t["min_bright"]:
        problem = "too_dark"
    elif m["red_ratio"] < t["min_red_ratio"] or m["corner"] > t["max_corner"]:
        problem = "not_retinal"
    elif m["brightness"] > t["max_bright"]:
        problem = "too_bright"
    elif m["blur"] < t["min_blur"]:
        problem = "blurry"
    return {"problem": problem, "metrics": m}