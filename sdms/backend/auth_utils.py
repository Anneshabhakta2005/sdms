# Shared helpers: password rules, hashing, login token, and decorators.

import os
import re
import datetime
from functools import wraps

import bcrypt
import jwt
from flask import request, jsonify, g

# ---------- Shared settings ----------
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

# ---------- Rules (same rules as in the React code) ----------
PASSWORD_REGEX = re.compile(r"^(?=.*[^A-Za-z0-9]).{8,}$")
ROLL_REGEX = re.compile(r"^\d{11}$", re.ASCII)
STUDENT_ID_REGEX = re.compile(r"^[A-Za-z0-9]{4,20}$")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_REGEX = re.compile(r"^\d{10,15}$", re.ASCII)

PASSWORD_MESSAGE = ("Password must be at least 8 characters long and include "
                    "at least one special character (for example @, #, $, !).")


def password_is_ok(password):
    # True if the password follows the rule.
    return PASSWORD_REGEX.fullmatch(password) is not None


def clean(data, key):
    # Get a text value from JSON data and remove spaces at both ends.
    return str(data.get(key, "")).strip()


# ---------- Password hashing ----------
def hash_password(plain_password):
    return bcrypt.hashpw(plain_password.encode(), bcrypt.gensalt()).decode()


def check_password(plain_password, saved_hash):
    return bcrypt.checkpw(plain_password.encode(), saved_hash.encode())


# ---------- Login token (JWT) ----------
def make_token(user_id, role):
    # The token is valid for 2 hours.
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=2),
    }
    return jwt.encode(payload, os.getenv("JWT_SECRET"), algorithm="HS256")


def login_required(func):
    # Put this above a route to allow only logged-in users.
    @wraps(func)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        # The header looks like:  Bearer <token>
        if not header.startswith("Bearer "):
            return jsonify(message="Please log in first"), 401
        token = header[7:]
        try:
            payload = jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=["HS256"])
        except jwt.ExpiredSignatureError:
            return jsonify(message="Your session has expired. Please log in again"), 401
        except jwt.InvalidTokenError:
            return jsonify(message="Invalid login token. Please log in again"), 401
        # g is a box that lives only for this one request
        g.user_id = payload["user_id"]
        g.role = payload["role"]
        return func(*args, **kwargs)
    return wrapper


def role_required(*allowed_roles):
    # Example:  @role_required("student")  or  @role_required("verifier", "admin")
    def decorator(func):
        @wraps(func)
        @login_required  # first check the user is logged in
        def wrapper(*args, **kwargs):
            if g.role not in allowed_roles:
                return jsonify(message="You are not allowed to do this"), 403
            return func(*args, **kwargs)
        return wrapper
    return decorator
