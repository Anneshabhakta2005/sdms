# routes/notification_routes.py - the student's notification list.
from flask import Blueprint, jsonify, g

from db import query, execute, clean
from auth_utils import login_required, role_required

notification_bp = Blueprint("notifications", __name__)


@notification_bp.route("/notifications", methods=["GET"])
@login_required
@role_required("student")
def list_notifications():
    rows = query("SELECT id, document_id, message, is_read, created_at FROM notifications "
                 "WHERE student_id = %s ORDER BY created_at DESC, id DESC", (g.user["id"],))
    unread = sum(1 for r in rows if not r["is_read"])
    return jsonify({"notifications": clean(rows), "unread": unread})


@notification_bp.route("/notifications/read-all", methods=["PUT"])
@login_required
@role_required("student")
def read_all():
    execute("UPDATE notifications SET is_read = 1 WHERE student_id = %s", (g.user["id"],))
    return jsonify({"message": "All notifications marked as read."})


@notification_bp.route("/notifications/<int:note_id>/read", methods=["PUT"])
@login_required
@role_required("student")
def read_one(note_id):
    execute("UPDATE notifications SET is_read = 1 WHERE id = %s AND student_id = %s", (note_id, g.user["id"]))
    return jsonify({"message": "Marked as read."})
