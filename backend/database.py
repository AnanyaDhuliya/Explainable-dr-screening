import base64
import json
import shutil
import sqlite3
import uuid
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

BASE = Path(__file__).parent
DB_PATH = BASE / "screenings.db"
RECORDS = BASE / "records"          # saved images, one folder per screening

NEW_COLUMNS = {
    "patient_name": "TEXT DEFAULT ''",
    "patient_phone": "TEXT DEFAULT ''",
    "patient_age": "TEXT DEFAULT ''",
    "focus_region": "TEXT DEFAULT ''",
    "hot_share": "REAL DEFAULT 0",
}

# Images saved from the analysis result (data URLs) and the names they get
EXPLAIN_IMAGES = {
    "heatmap": "heatmap",
    "focus_box": "focus_box",
    "focus_zoom": "focus_zoom",
    "focus_zoom_heat": "focus_zoom_heat",
}
IMAGE_KINDS = {"original", *EXPLAIN_IMAGES.values()}


def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with closing(_connect()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS screenings (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                prediction INTEGER NOT NULL,
                label TEXT NOT NULL,
                confidence REAL NOT NULL,
                recommendation_level TEXT NOT NULL,
                low_confidence INTEGER NOT NULL,
                probabilities TEXT NOT NULL
            )
            """
        )
        # Older databases get the newer columns added automatically
        existing = {row["name"] for row in conn.execute("PRAGMA table_info(screenings)")}
        for col, definition in NEW_COLUMNS.items():
            if col not in existing:
                conn.execute(f"ALTER TABLE screenings ADD COLUMN {col} {definition}")
        conn.commit()
    RECORDS.mkdir(exist_ok=True)


def _row_to_dict(row):
    d = dict(row)
    d["low_confidence"] = bool(d["low_confidence"])
    d["probabilities"] = json.loads(d["probabilities"])
    return d


def _save_data_url(data_url: str, path: Path):
    path.write_bytes(base64.b64decode(data_url.split(",", 1)[1]))


def save_screening(result: dict, patient: dict, original_img) -> str:
    screening_id = "SC-" + uuid.uuid4().hex[:6].upper()
    created_at = datetime.now(timezone.utc).isoformat()

    # Save the images so the report can be reopened later
    folder = RECORDS / screening_id
    folder.mkdir(parents=True, exist_ok=True)
    small = original_img.convert("RGB")
    small.thumbnail((512, 512))
    small.save(folder / "original.png")
    for key, name in EXPLAIN_IMAGES.items():
        if result.get(key):
            _save_data_url(result[key], folder / f"{name}.png")

    with closing(_connect()) as conn:
        conn.execute(
            """
            INSERT INTO screenings
            (id, created_at, prediction, label, confidence, recommendation_level,
             low_confidence, probabilities, patient_name, patient_phone, patient_age,
             focus_region, hot_share)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                screening_id,
                created_at,
                result["prediction"],
                result["label"],
                result["confidence"],
                result["recommendation_level"],
                int(result["low_confidence"]),
                json.dumps(result["probabilities"]),
                patient["name"],
                patient["phone"],
                patient["age"],
                result.get("focus_region", ""),
                result.get("hot_share", 0),
            ),
        )
        conn.commit()
    return screening_id


def list_screenings(limit=500):
    with closing(_connect()) as conn:
        rows = conn.execute(
            "SELECT * FROM screenings ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_screening(screening_id: str):
    with closing(_connect()) as conn:
        row = conn.execute(
            "SELECT * FROM screenings WHERE id = ?", (screening_id,)
        ).fetchone()
    return _row_to_dict(row) if row else None


def delete_screening(screening_id: str) -> bool:
    with closing(_connect()) as conn:
        cur = conn.execute("DELETE FROM screenings WHERE id = ?", (screening_id,))
        conn.commit()
        deleted = cur.rowcount > 0
    if deleted:
        shutil.rmtree(RECORDS / screening_id, ignore_errors=True)
    return deleted


def image_path(screening_id: str, kind: str):
    # Only known ids (checked against the database) and fixed names are allowed
    if kind not in IMAGE_KINDS or get_screening(screening_id) is None:
        return None
    path = RECORDS / screening_id / f"{kind}.png"
    return path if path.exists() else None