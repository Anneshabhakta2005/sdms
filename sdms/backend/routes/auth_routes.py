# Register, login, change password, and "who am I".

from datetime import datetime, timedelta

import pymysql
from flask import Blueprint, request, jsonify, g

from db import fetch_all, fetch_one, execute
from auth_utils import (
    ROLL_REGEX, STUDENT_ID_REGEX, EMAIL_REGEX, PHONE_REGEX,
    PASSWORD_MESSAGE, password_is_ok, clean,
    hash_password, check_password, make_token, login_required,
)

auth_bp = Blueprint("auth", __name__)

INVALID_LOGIN = "Invalid Roll Number/Student ID or password"
MAX_WRONG_TRIES = 5
LOCK_MINUTES = 15


def student_info(row):
    # The student data we send to the browser (never the password hash).
    return {
        "id": row["id"], "role": "student", "full_name": row["full_name"],
        "roll_no": row["roll_no"], "student_id": row["student_id"],
        "email": row["email"], "course": row["course"], "semester": row["semester"],
    }


def staff_info(row):
    return {
        "id": row["id"], "role": row["role"], "full_name": row["full_name"],
        "staff_id": row["staff_id"], "email": row["email"],
    }


# ---------------- REGISTER ----------------
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    full_name = clean(data, "full_name")
    roll_no = clean(data, "roll_no")
    student_id = clean(data, "student_id")
    email = clean(data, "email").lower()
    phone = clean(data, "phone")
    course = clean(data, "course")
    semester = clean(data, "semester")
    password = str(data.get("password", ""))
    confirm_password = str(data.get("confirm_password", ""))

    # Check every field by hand
    if full_name == "" or len(full_name) > 100:
        return jsonify(message="Please enter a valid Full Name"), 400
    if not ROLL_REGEX.fullmatch(roll_no):
        return jsonify(message="Roll Number must be exactly 11 digits"), 400
    if not STUDENT_ID_REGEX.fullmatch(student_id):
        return jsonify(message="Student ID must be 4 to 20 letters or numbers"), 400
    if not EMAIL_REGEX.fullmatch(email) or len(email) > 100:
        return jsonify(message="Please enter a valid Email"), 400
    if not PHONE_REGEX.fullmatch(phone):
        return jsonify(message="Phone must be 10 to 15 digits"), 400
    if course == "" or len(course) > 50:
        return jsonify(message="Please enter a valid Course"), 400
    if not semester.isdigit() or not (1 <= int(semester) <= 12):
        return jsonify(message="Semester must be a number from 1 to 12"), 400
    if not password_is_ok(password):
        return jsonify(message=PASSWORD_MESSAGE), 400
    if password != confirm_password:
        return jsonify(message="Passwords do not match"), 400

    # Roll Number, Student ID and Email must be unique
    found = fetch_all(
        "SELECT roll_no, student_id, email FROM students "
        "WHERE roll_no = %s OR student_id = %s OR email = %s",
        (roll_no, student_id, email),
    )
    for row in found:
        if row["roll_no"] == roll_no:
            return jsonify(message="This Roll Number is already registered"), 409
        if row["student_id"].lower() == student_id.lower():
            return jsonify(message="This Student ID is already registered"), 409
        if row["email"].lower() == email:
            return jsonify(message="This Email is already registered"), 409

    # A student ID must not be the same as a staff ID (they share one login box)
    if fetch_one("SELECT id FROM staff WHERE staff_id = %s", (student_id,)):
        return jsonify(message="This Student ID is already registered"), 409

    try:
        execute(
            "INSERT INTO students (full_name, roll_no, student_id, email, phone, course, "
            "semester, password_hash) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (full_name, roll_no, student_id, email, phone, course, int(semester),
             hash_password(password)),
        )
    except pymysql.err.IntegrityError:
        # Happens if two people register the same value at the same moment
        return jsonify(message="Roll Number, Student ID or Email already exists"), 409

    return jsonify(message="Registration successful. You can log in now."), 201


# ---------------- LOGIN ----------------
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    login_id = clean(data, "login_id")
    password = str(data.get("password", ""))

    if login_id == "" or password == "":
        return jsonify(message="Please enter your ID and password"), 400

    # 11 digits = Roll Number. Otherwise = Student ID or Staff ID.
    student = None
    if ROLL_REGEX.fullmatch(login_id):
        student = fetch_one("SELECT * FROM students WHERE roll_no = %s", (login_id,))
    elif STUDENT_ID_REGEX.fullmatch(login_id):
        student = fetch_one("SELECT * FROM students WHERE student_id = %s", (login_id,))
    else:
        return jsonify(message=INVALID_LOGIN), 401

    # ----- Student login -----
    if student is not None:
        now = datetime.now()

        # Is the account locked?
        if student["locked_until"] is not None and student["locked_until"] > now:
            seconds_left = (student["locked_until"] - now).total_seconds()
            minutes_left = int(seconds_left // 60) + 1
            return jsonify(message=f"Account is locked. Try again after {minutes_left} minute(s)."), 403

        # Correct password
        if check_password(password, student["password_hash"]):
            execute("UPDATE students SET failed_attempts = 0, locked_until = NULL WHERE id = %s",
                    (student["id"],))
            token = make_token(student["id"], "student")
            return jsonify(token=token, user=student_info(student))

        # Wrong password: count it
        tries = student["failed_attempts"] + 1
        if tries >= MAX_WRONG_TRIES:
            lock_time = now + timedelta(minutes=LOCK_MINUTES)
            execute("UPDATE students SET failed_attempts = 0, locked_until = %s WHERE id = %s",
                    (lock_time, student["id"]))
            return jsonify(message="Too many wrong tries. Account locked for 15 minutes."), 403
        execute("UPDATE students SET failed_attempts = %s WHERE id = %s", (tries, student["id"]))
        return jsonify(message=INVALID_LOGIN), 401

    # ----- Staff login (Verifier / Admin) -----
    staff = fetch_one("SELECT * FROM staff WHERE staff_id = %s", (login_id,))
    if staff is not None and check_password(password, staff["password_hash"]):
        token = make_token(staff["id"], staff["role"])
        return jsonify(token=token, user=staff_info(staff))

    return jsonify(message=INVALID_LOGIN), 401


# ---------------- WHO AM I ----------------
@auth_bp.route("/me", methods=["GET"])
@login_required
def me():
    if g.role == "student":
        row = fetch_one("SELECT * FROM students WHERE id = %s", (g.user_id,))
        if row is None:
            return jsonify(message="User not found"), 404
        return jsonify(user=student_info(row))
    row = fetch_one("SELECT * FROM staff WHERE id = %s", (g.user_id,))
    if row is None:
        return jsonify(message="User not found"), 404
    return jsonify(user=staff_info(row))


# ---------------- CHANGE PASSWORD ----------------
@auth_bp.route("/change-password", methods=["POST"])
@login_required
def change_password():
    data = request.get_json(silent=True) or {}
    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))
    confirm_password = str(data.get("confirm_password", ""))

    # Get the saved hash from the correct table
    if g.role == "student":
        row = fetch_one("SELECT password_hash FROM students WHERE id = %s", (g.user_id,))
    else:
        row = fetch_one("SELECT password_hash FROM staff WHERE id = %s", (g.user_id,))
    if row is None:
        return jsonify(message="User not found"), 404

    if not check_password(current_password, row["password_hash"]):
        return jsonify(message="Current password is wrong"), 400
    if not password_is_ok(new_password):
        return jsonify(message=PASSWORD_MESSAGE), 400
    if new_password != confirm_password:
        return jsonify(message="Passwords do not match"), 400
    if new_password == current_password:
        return jsonify(message="New password cannot be the same as the old password"), 400

    new_hash = hash_password(new_password)
    if g.role == "student":
        execute("UPDATE students SET password_hash = %s WHERE id = %s", (new_hash, g.user_id))
    else:
        execute("UPDATE staff SET password_hash = %s WHERE id = %s", (new_hash, g.user_id))
    return jsonify(message="Password changed successfully")
