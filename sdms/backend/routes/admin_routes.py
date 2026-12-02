# Admin: dashboard counts, report with filters, add a verifier.

import re

import pymysql
from flask import Blueprint, request, jsonify

from db import fetch_all, fetch_one, execute
from auth_utils import (
    role_required, clean, password_is_ok, hash_password,
    PASSWORD_MESSAGE, STUDENT_ID_REGEX, EMAIL_REGEX,
)

admin_bp = Blueprint("admin", __name__)

DATE_REGEX = re.compile(r"^\d{4}-\d{2}-\d{2}$", re.ASCII)
ALL_STATUSES = ["uploaded", "valid", "not_valid", "verified", "rejected", "resubmitted"]


@admin_bp.route("/admin/stats", methods=["GET"])
@role_required("admin")
def stats():
    row = fetch_one(
        "SELECT COUNT(*) AS total, "
        "SUM(status IN ('valid', 'resubmitted')) AS pending, "
        "SUM(status = 'verified') AS verified, "
        "SUM(status = 'rejected') AS rejected "
        "FROM documents"
    )
    # SUM gives None when the table is empty, so we use "or 0"
    return jsonify(
        total=int(row["total"] or 0),
        pending=int(row["pending"] or 0),
        verified=int(row["verified"] or 0),
        rejected=int(row["rejected"] or 0),
    )


@admin_bp.route("/admin/documents", methods=["GET"])
@role_required("admin")
def all_documents():
    date_from = request.args.get("date_from", "").strip()
    date_to = request.args.get("date_to", "").strip()
    course = request.args.get("course", "").strip()
    status = request.args.get("status", "").strip()

    # Check the filters
    if date_from != "" and not DATE_REGEX.fullmatch(date_from):
        return jsonify(message="Invalid From date"), 400
    if date_to != "" and not DATE_REGEX.fullmatch(date_to):
        return jsonify(message="Invalid To date"), 400
    if status != "" and status not in ALL_STATUSES:
        return jsonify(message="Invalid status"), 400

    # We add fixed pieces of SQL only. The user's values go into params (safe %s).
    sql = (
        "SELECT d.id, d.doc_type, d.file_name, d.status, d.remarks, d.uploaded_at, d.verified_at, "
        "s.full_name, s.roll_no, s.course, v.full_name AS verified_by_name "
        "FROM documents d JOIN students s ON s.id = d.student_id "
        "LEFT JOIN staff v ON v.id = d.verified_by WHERE 1 = 1"
    )
    params = []
    if date_from != "":
        sql += " AND DATE(d.uploaded_at) >= %s"
        params.append(date_from)
    if date_to != "":
        sql += " AND DATE(d.uploaded_at) <= %s"
        params.append(date_to)
    if course != "":
        sql += " AND s.course = %s"
        params.append(course)
    if status != "":
        sql += " AND d.status = %s"
        params.append(status)
    sql += " ORDER BY d.uploaded_at DESC"

    rows = fetch_all(sql, tuple(params))

    # List of courses for the filter drop-down
    course_rows = fetch_all("SELECT DISTINCT course FROM students ORDER BY course")
    courses = [item["course"] for item in course_rows]

    return jsonify(documents=rows, courses=courses)


@admin_bp.route("/admin/verifier", methods=["POST"])
@role_required("admin")
def add_verifier():
    data = request.get_json(silent=True) or {}
    staff_id = clean(data, "staff_id")
    full_name = clean(data, "full_name")
    email = clean(data, "email").lower()
    password = str(data.get("password", ""))

    if not STUDENT_ID_REGEX.fullmatch(staff_id):
        return jsonify(message="Staff ID must be 4 to 20 letters or numbers"), 400
    if full_name == "" or len(full_name) > 100:
        return jsonify(message="Please enter a valid Full Name"), 400
    if not EMAIL_REGEX.fullmatch(email) or len(email) > 100:
        return jsonify(message="Please enter a valid Email"), 400
    if not password_is_ok(password):
        return jsonify(message=PASSWORD_MESSAGE), 400

    # Staff ID must not be used by another staff member or by a student
    if fetch_one("SELECT id FROM staff WHERE staff_id = %s", (staff_id,)):
        return jsonify(message="This Staff ID already exists"), 409
    if fetch_one("SELECT id FROM students WHERE student_id = %s", (staff_id,)):
        return jsonify(message="This Staff ID already exists"), 409

    try:
        execute(
            "INSERT INTO staff (staff_id, full_name, email, role, password_hash) "
            "VALUES (%s, %s, %s, 'verifier', %s)",
            (staff_id, full_name, email, hash_password(password)),
        )
    except pymysql.err.IntegrityError:
        return jsonify(message="This Staff ID already exists"), 409

    return jsonify(message="Verifier added successfully"), 201
