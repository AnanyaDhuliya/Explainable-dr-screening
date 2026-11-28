import hashlib
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from functools import wraps
from pathlib import Path

from flask import jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

BASE = Path(__file__).parent
DB_PATH = BASE / "screenings.db"
COOKIE = "dr_session"
SESSION_SECONDS = 8 * 3600
ROLES = {"doctor", "nurse", "health_worker"}
MAX_FAILS = 5
LOCK_SECONDS = 300


def _load_env():
    path = BASE / ".env"
    if path.exists():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                os.environ.setdefault(key.strip(), value.strip())


_load_env()
SIGNUP_CODE = os.environ.get("DR_SIGNUP_CODE", "")
_DUMMY_HASH = generate_password_hash("not-a-real-password")
_fails = {}   # failed attempts, kept in memory


def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_auth():
    # Call this AFTER database.init_db(), because it adds a column to screenings
    with closing(_connect()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                hospital TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at INTEGER NOT NULL
            )
            """
        )
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(screenings)")}
        if "created_by" not in cols:
            conn.execute("ALTER TABLE screenings ADD COLUMN created_by TEXT DEFAULT ''")
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
        conn.commit()


def set_created_by(screening_id, label):
    with closing(_connect()) as conn:
        conn.execute("UPDATE screenings SET created_by = ? WHERE id = ?", (label, screening_id))
        conn.commit()


# ---------- helpers ----------

def _err(message, code, status):
    return jsonify({"error": message, "error_code": code}), status


def _public(user):
    return {
        "id": user["id"],
        "name": user["name"],
        "hospital": user["hospital"],
        "email": user["email"],
        "role": user["role"],
    }


def staff_label(user):
    return f'{user["name"]}, {user["hospital"]}' if user["hospital"] else user["name"]


def _is_locked(key):
    entry = _fails.get(key)
    return bool(entry and entry["until"] > time.time())


def _record_fail(key):
    entry = _fails.setdefault(key, {"count": 0, "until": 0})
    entry["count"] += 1
    if entry["count"] >= MAX_FAILS:
        entry["until"] = time.time() + LOCK_SECONDS
        entry["count"] = 0


def _hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _login_response(user):
    token = secrets.token_urlsafe(32)
    with closing(_connect()) as conn:
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (_hash_token(token), user["id"], int(time.time()) + SESSION_SECONDS),
        )
        conn.commit()
    resp = jsonify({"status": "ok", "user": _public(user)})
    # secure=True is needed once the site is served over HTTPS
    resp.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="Lax", secure=False)
    return resp


def current_user():
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    with closing(_connect()) as conn:
        row = conn.execute(
            """
            SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
            """,
            (_hash_token(token), int(time.time())),
        ).fetchone()
    return dict(row) if row else None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if current_user() is None:
            return _err("Please log in.", "login_required", 401)
        return fn(*args, **kwargs)

    return wrapper


# ---------- routes ----------

def register_auth_routes(app):
    @app.route("/api/auth/signup", methods=["POST"])
    def signup():
        data = request.get_json(silent=True) or {}
        key = f"signup:{request.remote_addr}"

        if not SIGNUP_CODE:
            return _err("Sign-up is disabled.", "signup_disabled", 403)
        if _is_locked(key):
            return _err("Too many attempts. Try again later.", "too_many_attempts", 429)
        if not secrets.compare_digest(str(data.get("code", "")).encode(), SIGNUP_CODE.encode()):
            _record_fail(key)
            return _err("Wrong access code.", "bad_code", 403)

        name = " ".join(str(data.get("name", "")).split())
        hospital = " ".join(str(data.get("hospital", "")).split())
        email = str(data.get("email", "")).strip().lower()
        role = str(data.get("role", ""))
        password = str(data.get("password", ""))

        if not 2 <= len(name) <= 80:
            return _err("Enter your full name.", "bad_staff_name", 400)
        if len(hospital) > 100:
            return _err("Hospital name is too long.", "bad_staff_name", 400)
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(email) > 120:
            return _err("Enter a valid email.", "bad_email", 400)
        if role not in ROLES:
            return _err("Choose a role.", "bad_role", 400)
        if not 8 <= len(password) <= 128:
            return _err("Password must be 8 to 128 characters.", "bad_password", 400)

        try:
            with closing(_connect()) as conn:
                cur = conn.execute(
                    "INSERT INTO users (name, hospital, email, role, password_hash, created_at) "
                    "VALUES (?, ?, ?, ?, ?, ?)",
                    (name, hospital, email, role, generate_password_hash(password), int(time.time())),
                )
                conn.commit()
                user_id = cur.lastrowid
        except sqlite3.IntegrityError:
            return _err("This email is already registered.", "email_taken", 409)

        return _login_response(
            {"id": user_id, "name": name, "hospital": hospital, "email": email, "role": role}
        )

    @app.route("/api/auth/login", methods=["POST"])
    def login():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        key = f"login:{request.remote_addr}:{email}"

        if _is_locked(key):
            return _err("Too many attempts. Try again in a few minutes.", "too_many_attempts", 429)

        with closing(_connect()) as conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

        # check a hash even when the user does not exist, so timing does not reveal it
        stored = row["password_hash"] if row else _DUMMY_HASH
        if not check_password_hash(stored, password) or row is None:
            _record_fail(key)
            return _err("Wrong email or password.", "bad_login", 401)

        _fails.pop(key, None)
        return _login_response(dict(row))

    @app.route("/api/auth/me")
    def me():
        user = current_user()
        if user is None:
            return _err("Not logged in.", "login_required", 401)
        return jsonify({"status": "ok", "user": _public(user)})

    @app.route("/api/auth/logout", methods=["POST"])
    def logout():
        token = request.cookies.get(COOKIE)
        if token:
            with closing(_connect()) as conn:
                conn.execute("DELETE FROM sessions WHERE token_hash = ?", (_hash_token(token),))
                conn.commit()
        resp = jsonify({"status": "ok"})
        resp.delete_cookie(COOKIE)
        return resp