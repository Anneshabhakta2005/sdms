# routes/verifier_routes.py - the Verifier sees pending documents and decides.
import sys
from flask import Blueprint, request, jsonify, g

from db import query, execute, clean
from auth_utils import login_required, role_required, utc_now

verifier_bp = Blueprint("verifier", __name__)


def bad(message, code=400):
    return jsonify({"message": message}), code


# ---------------------------------------------------------------- PENDING LIST
@verifier_bp.route("/verifier/pending", methods=["GET"])
@login_required
@role_required("verifier", "admin")
def pending():
    rows = query(
        "SELECT d.id, d.doc_type, d.file_name, d.file_size, d.status, d.uploaded_at, "
        "s.full_name, s.roll_no, s.student_id, s.course, s.semester "
        "FROM documents d JOIN students s ON s.id = d.student_id "
        "WHERE d.status IN ('valid', 'resubmitted') ORDER BY d.uploaded_at ASC")
    return jsonify(clean(rows))


# ---------------------------------------------------------------- DECISION
@verifier_bp.route("/verifier/documents/<int:doc_id>", methods=["PUT"])
@login_required
@role_required("verifier", "admin")
def decide(doc_id):
    data = request.get_json(silent=True) or {}
    decision = (data.get("decision") or "").strip().lower()
    remarks = (data.get("remarks") or "").strip()

    if decision not in ("verified", "rejected"):
        return bad("Decision must be Verified or Rejected.")
    if decision == "rejected" and not remarks:
        return bad("Remarks are required when rejecting a document.")

    doc = query("SELECT id, student_id, doc_type, file_name, status FROM documents WHERE id = %s", (doc_id,), one=True)
    if not doc:
        return bad("Document not found.", 404)
    if doc["status"] not in ("valid", "resubmitted"):
        return bad("This document is not waiting for verification.")

    execute("UPDATE documents SET status=%s, remarks=%s, verified_by=%s, verified_at=%s WHERE id=%s",
            (decision, remarks or None, g.user["id"], utc_now(), doc_id))

    # Tell the student. If this step fails, the decision is still saved.
    text = f"Your {doc['doc_type']} ({doc['file_name']}) was {decision.capitalize()}."
    if decision == "rejected":
        text += f" Remarks: {remarks}"
    try:
        execute("INSERT INTO notifications (student_id, document_id, message) VALUES (%s, %s, %s)",
                (doc["student_id"], doc_id, text))
    except Exception as error:
        print("Notification error:", error, file=sys.stderr)
        return jsonify({"message": "Decision saved, but the notification could not be created.", "warning": True})
    return jsonify({"message": f"Document marked as {decision.capitalize()}."})
