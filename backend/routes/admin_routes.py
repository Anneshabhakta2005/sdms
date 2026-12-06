# routes/admin_routes.py - Admin: counts, report with filters, add Verifier.
from flask import Blueprint, request, jsonify

from db import query, execute, clean
from auth_utils import (
    PASSWORD_MESSAGE, STUDENT_ID_REGEX, EMAIL_REGEX, is_strong_password, hash_password,
    login_required, role_required,
)

admin_bp = Blueprint("admin", __name__)


def bad(message, code=400):
    return jsonify({"message": message}), code


@admin_bp.route("/admin/stats", methods=["GET"])
@login_required
@role_required("admin")
def stats():
    row = query(
        "SELECT COUNT(*) AS total, "
        "COALESCE(SUM(status IN ('valid','resubmitted')), 0) AS pending, "
        "COALESCE(SUM(status = 'verified'), 0) AS verified, "
        "COALESCE(SUM(status = 'rejected'), 0) AS rejected, "
        "COALESCE(SUM(status = 'not_valid'), 0) AS not_valid FROM documents", one=True)
    students = query("SELECT COUNT(*) AS n FROM students", one=True)["n"]
    return jsonify({k: int(v) for k, v in row.items()} | {"students": int(students)})


@admin_bp.route("/admin/documents", methods=["GET"])
@login_required
@role_required("admin")
def documents_report():
    """Filters (all optional): from, to (YYYY-MM-DD), course, status."""
    sql = ("SELECT d.id, d.doc_type, d.file_name, d.status, d.remarks, d.uploaded_at, d.verified_at, "
           "s.full_name, s.roll_no, s.student_id, s.course, s.semester, v.full_name AS verified_by_name "
           "FROM documents d JOIN students s ON s.id = d.student_id "
           "LEFT JOIN staff v ON v.id = d.verified_by WHERE 1=1")
    params = []
    date_from = request.args.get("from", "").strip()
    date_to = request.args.get("to", "").strip()
    course = request.args.get("course", "").strip()
    status = request.args.get("status", "").strip()
    if date_from:
        sql += " AND DATE(d.uploaded_at) >= %s"; params.append(date_from)
    if date_to:
        sql += " AND DATE(d.uploaded_at) <= %s"; params.append(date_to)
    if course:
        sql += " AND s.course = %s"; params.append(course)
    if status:
        sql += " AND d.status = %s"; params.append(status)
    sql += " ORDER BY d.uploaded_at DESC, d.id DESC"
    return jsonify(clean(query(sql, tuple(params))))


@admin_bp.route("/admin/staff", methods=["GET"])
@login_required
@role_required("admin")
def staff_list():
    return jsonify(clean(query("SELECT id, staff_id, full_name, email, role, created_at FROM staff ORDER BY id")))


@admin_bp.route("/admin/verifier", methods=["POST"])
@login_required
@role_required("admin")
def add_verifier():
    data = request.get_json(silent=True) or {}
    staff_id = (data.get("staff_id") or "").strip()
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if not (staff_id and full_name and email and password):
        return bad("Please fill in all the fields.")
    if not STUDENT_ID_REGEX.match(staff_id):
        return bad("Staff ID must be 4 to 20 letters or numbers.")
    if not EMAIL_REGEX.match(email):
        return bad("Please enter a valid email address.")
    if not is_strong_password(password):
        return bad(PASSWORD_MESSAGE)
    if query("SELECT id FROM staff WHERE staff_id = %s", (staff_id,), one=True) \
            or query("SELECT id FROM students WHERE student_id = %s", (staff_id,), one=True):
        return bad("This Staff ID already exists.", 409)
    execute("INSERT INTO staff (staff_id, full_name, email, role, password_hash) VALUES (%s,%s,%s,'verifier',%s)",
            (staff_id, full_name, email, hash_password(password)))
    return jsonify({"message": "Verifier account created."}), 201
