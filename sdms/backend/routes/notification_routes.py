# Notifications for students.

from flask import Blueprint, jsonify, g

from db import fetch_all, fetch_one, execute
from auth_utils import role_required

notification_bp = Blueprint("notifications", __name__)


@notification_bp.route("/notifications", methods=["GET"])
@role_required("student")
def my_notifications():
    rows = fetch_all(
        "SELECT id, document_id, message, is_read, created_at FROM notifications "
        "WHERE student_id = %s ORDER BY created_at DESC",
        (g.user_id,),
    )
    unread = 0
    for row in rows:
        if row["is_read"] == 0:
            unread = unread + 1
    return jsonify(notifications=rows, unread_count=unread)


@notification_bp.route("/notifications/<int:note_id>/read", methods=["PUT"])
@role_required("student")
def mark_read(note_id):
    # Only my own notification
    note = fetch_one(
        "SELECT id FROM notifications WHERE id = %s AND student_id = %s", (note_id, g.user_id)
    )
    if note is None:
        return jsonify(message="Notification not found"), 404
    execute("UPDATE notifications SET is_read = 1 WHERE id = %s", (note_id,))
    return jsonify(message="Marked as read")
