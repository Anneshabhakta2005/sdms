# auth_utils.py - password rules, password hashing, login token and role checks.
import os
import re
from datetime import datetime, timedelta, timezone
from functools import wraps

import bcrypt
import jwt
from flask import request, jsonify, g

# ---------- simple rules (same rules are also used in the React pages) ----------
PASSWORD_REGEX = re.compile(r"^(?=.*[^A-Za-z0-9]).{8,}$")   # 8+ characters and 1 special character
ROLL_REGEX = re.compile(r"^\d{11}$")                          # exactly 11 digits
STUDENT_ID_REGEX = re.compile(r"^[A-Za-z0-9]{4,20}$")         # letters and numbers, 4 to 20
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_REGEX = re.compile(r"^\d{10}$")

PASSWORD_MESSAGE = ("Password must be at least 8 characters long and include at least one "
                    "special character (for example @, #, $, !).")


def utc_now():
    """Current time in UTC (without time zone, so it matches MySQL DATETIME)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def is_strong_password(password):
    return bool(PASSWORD_REGEX.match(password or ""))


def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")


def check_password(password, password_hash):
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


# ---------- login token (JWT) ----------
def make_token(user_id, role, name):
    payload = {
        "sub": str(user_id),
        "role": role,
        "name": name,
        "exp": datetime.now(timezone.utc) + timedelta(hours=2),   # token works for 2 hours
    }
    return jwt.encode(payload, os.getenv("JWT_SECRET", "dev-secret"), algorithm="HS256")


def login_required(f):
    """Use on a route that needs a logged-in user. Puts the user in g.user."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"message": "Please log in first."}), 401
        token = header.split(" ", 1)[1]
        try:
            data = jwt.decode(token, os.getenv("JWT_SECRET", "dev-secret"), algorithms=["HS256"])
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Your session has expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Invalid login. Please log in again."}), 401
        g.user = {"id": int(data["sub"]), "role": data["role"], "name": data["name"]}
        return f(*args, **kwargs)
    return wrapper


def role_required(*roles):
    """Use under @login_required. Example: @role_required('admin')"""
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            if g.user["role"] not in roles:
                return jsonify({"message": "Access denied."}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorator
