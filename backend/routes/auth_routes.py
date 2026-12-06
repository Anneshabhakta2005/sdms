# routes/auth_routes.py - register, login, change password, and "who am I".
from datetime import timedelta
from flask import Blueprint, request, jsonify, g

from db import query, execute
from auth_utils import (
    PASSWORD_MESSAGE, ROLL_REGEX, STUDENT_ID_REGEX, EMAIL_REGEX, PHONE_REGEX,
    is_strong_password, hash_password, check_password, make_token,
    login_required, utc_now,
)

auth_bp = Blueprint("auth", __name__)

MAX_WRONG_TRIES = 5          # lock after 5 wrong passwords
LOCK_MINUTES = 15            # lock time
WRONG_LOGIN = "Invalid Roll Number/Student ID or password."


def bad(message, code=400):
    return jsonify({"message": message}), code


# ---------------------------------------------------------------- REGISTER
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    roll_no = (data.get("roll_no") or "").strip()
    student_id = (data.get("student_id") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    course = (data.get("course") or "").strip()
    semester = str(data.get("semester") or "").strip()
    password = data.get("password") or ""
    confirm = data.get("confirm_password") or ""

    # 1. all fields are needed
    if not (full_name and roll_no and student_id and email and phone and course and semester and password and confirm):
        return bad("Please fill in all the fields.")
    # 2. format checks
    if not ROLL_REGEX.match(roll_no):
        return bad("Roll Number must be exactly 11 digits.")
    if not STUDENT_ID_REGEX.match(student_id):
        return bad("Student ID must be 4 to 20 letters or numbers.")
    if ROLL_REGEX.match(student_id):
        return bad("Student ID cannot be an 11-digit number (that is a Roll Number).")
    if not EMAIL_REGEX.match(email):
        return bad("Please enter a valid email address.")
    if not PHONE_REGEX.match(phone):
        return bad("Phone number must be 10 digits.")
    if not semester.isdigit() or not (1 <= int(semester) <= 8):
        return bad("Semester must be a number from 1 to 8.")
    # 3. password rules
    if not is_strong_password(password):
        return bad(PASSWORD_MESSAGE)
    if password != confirm:
        return bad("Passwords do not match.")
    # 4. must be unique
    if query("SELECT id FROM students WHERE roll_no = %s", (roll_no,), one=True):
        return bad("This Roll Number already exists.", 409)
    if query("SELECT id FROM students WHERE student_id = %s", (student_id,), one=True) \
            or query("SELECT id FROM staff WHERE staff_id = %s", (student_id,), one=True):
        return bad("This Student ID already exists.", 409)
    if query("SELECT id FROM students WHERE email = %s", (email,), one=True):
        return bad("This Email already exists.", 409)

    execute(
        "INSERT INTO students (full_name, roll_no, student_id, email, phone, course, semester, password_hash) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
        (full_name, roll_no, student_id, email, phone, course, int(semester), hash_password(password)),
    )
    return jsonify({"message": "Registration successful. You can now log in."}), 201


# ---------------------------------------------------------------- LOGIN
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    identifier = (data.get("identifier") or "").strip()
    password = data.get("password") or ""
    if not identifier or not password:
        return bad("Please enter your Roll Number or Student ID and your password.")

    # 11 digits = Roll Number, anything else = Student ID
    if ROLL_REGEX.match(identifier):
        student = query("SELECT * FROM students WHERE roll_no = %s", (identifier,), one=True)
    else:
        student = query("SELECT * FROM students WHERE student_id = %s", (identifier,), one=True)

    if student:
        # is the account locked?
        if student["locked_until"] and student["locked_until"] > utc_now():
            return bad("Account locked for 15 minutes because of too many wrong attempts.", 423)
        if not check_password(password, student["password_hash"]):
            attempts = student["failed_attempts"] + 1
            if attempts >= MAX_WRONG_TRIES:
                execute("UPDATE students SET failed_attempts = 0, locked_until = %s WHERE id = %s",
                        (utc_now() + timedelta(minutes=LOCK_MINUTES), student["id"]))
                return bad("Too many wrong attempts. Account locked for 15 minutes.", 423)
            execute("UPDATE students SET failed_attempts = %s WHERE id = %s", (attempts, student["id"]))
            return bad(WRONG_LOGIN, 401)
        # correct password
        execute("UPDATE students SET failed_attempts = 0, locked_until = NULL WHERE id = %s", (student["id"],))
        token = make_token(student["id"], "student", student["full_name"])
        return jsonify({"token": token, "user": {
            "id": student["id"], "role": "student", "name": student["full_name"],
            "roll_no": student["roll_no"], "student_id": student["student_id"]}})

    # not a student: maybe staff (Verifier / Admin) using the Staff ID
    staff = query("SELECT * FROM staff WHERE staff_id = %s", (identifier,), one=True)
    if staff and check_password(password, staff["password_hash"]):
        token = make_token(staff["id"], staff["role"], staff["full_name"])
        return jsonify({"token": token, "user": {
            "id": staff["id"], "role": staff["role"], "name": staff["full_name"], "staff_id": staff["staff_id"]}})

    return bad(WRONG_LOGIN, 401)


# ---------------------------------------------------------------- CHANGE PASSWORD
@auth_bp.route("/change-password", methods=["POST"])
@login_required
def change_password():
    data = request.get_json(silent=True) or {}
    current = data.get("current_password") or ""
    new = data.get("new_password") or ""
    confirm = data.get("confirm_password") or ""
    if not (current and new and confirm):
        return bad("Please fill in all the fields.")
    if not is_strong_password(new):
        return bad(PASSWORD_MESSAGE)
    if new != confirm:
        return bad("Passwords do not match.")

    table = "students" if g.user["role"] == "student" else "staff"
    row = query(f"SELECT password_hash FROM {table} WHERE id = %s", (g.user["id"],), one=True)  # table name is fixed by us, not by the user
    if not row or not check_password(current, row["password_hash"]):
        return bad("Current password is wrong.")
    if current == new:
        return bad("New password must be different from the old password.")
    execute(f"UPDATE {table} SET password_hash = %s WHERE id = %s", (hash_password(new), g.user["id"]))
    return jsonify({"message": "Password changed successfully."})


# ---------------------------------------------------------------- ME
@auth_bp.route("/me", methods=["GET"])
@login_required
def me():
    if g.user["role"] == "student":
        row = query("SELECT id, full_name, roll_no, student_id, email, phone, course, semester "
                    "FROM students WHERE id = %s", (g.user["id"],), one=True)
    else:
        row = query("SELECT id, full_name, staff_id, email, role FROM staff WHERE id = %s", (g.user["id"],), one=True)
    if not row:
        return bad("User not found.", 404)
    row["role"] = g.user["role"]
    return jsonify(row)
