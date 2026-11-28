import json
import sqlite3
import uuid
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(__file__).parent / "screenings.db"


def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row   # lets us read columns by name
    return conn


def init_db():
    # Creates the table the first time. Does nothing if it already exists.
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
        conn.commit()


def _row_to_dict(row):
    d = dict(row)
    d["low_confidence"] = bool(d["low_confidence"])
    d["probabilities"] = json.loads(d["probabilities"])
    return d


def save_screening(result: dict) -> str:
    screening_id = "SC-" + uuid.uuid4().hex[:6].upper()
    created_at = datetime.now(timezone.utc).isoformat()
    with closing(_connect()) as conn:
        conn.execute(
            "INSERT INTO screenings VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                screening_id,
                created_at,
                result["prediction"],
                result["label"],
                result["confidence"],
                result["recommendation_level"],
                int(result["low_confidence"]),
                json.dumps(result["probabilities"]),
            ),
        )
        conn.commit()
    return screening_id


def list_screenings(limit=200):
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