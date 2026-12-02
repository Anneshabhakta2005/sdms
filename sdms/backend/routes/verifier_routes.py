# Verifier: see pending documents and mark them Verified or Rejected.

from datetime import datetime

from flask import Blueprint, request, jsonify, g

from db import fetch_all, fetch_one, execute
from auth_utils import role_required, clean

verifier_bp = Blueprint("verifier", __name__)


@verifier_bp.route("/verifier/pending", methods=["GET"])
@role_required("verifier")
def pending_documents():
    # Pending = valid files that nobody has checked yet, and resubmitted files
    rows = fetch_all(
        "SELECT d.id, d.doc_type, d.file_name, d.file_size, d.status, d.uploaded_at, "
        "s.full_name, s.roll_no, s.course "
        "FROM documents d JOIN students s ON s.id = d.student_id "
        "WHERE d.status IN ('valid', 'resubmitted') ORDER BY d.uploaded_at ASC"
    )
    return jsonify(documents=rows)


@verifier_bp.route("/verifier/documents/<int:doc_id>", methods=["PUT"])
@role_required("verifier")
def decide_document(doc_id):
    data = request.get_json(silent=True) or {}
    decision = clean(data, "decision")   # "verified" or "rejected"
    remarks = clean(data, "remarks")

    if decision not in ("verified", "rejected"):
        return jsonify(message="Decision must be verified or rejected"), 400
    if decision == "rejected" and remarks == "":
        return jsonify(message="Remarks are required when rejecting a document"), 400
    if len(remarks) > 500:
        return jsonify(message="Remarks are too long (maximum 500 characters)"), 400

    doc = fetch_one("SELECT id, student_id, doc_type, status FROM documents WHERE id = %s", (doc_id,))
    if doc is None:
        return jsonify(message="Document not found"), 404
    if doc["status"] not in ("valid", "resubmitted"):
        return jsonify(message="This document is not waiting for verification"), 409

    # Save the decision with the verifier and the date
    execute(
        "UPDATE documents SET status = %s, remarks = %s, verified_by = %s, verified_at = %s "
        "WHERE id = %s",
        (decision, remarks or None, g.user_id, datetime.now(), doc_id),
    )

    # Tell the student (shows in the Notifications page)
    if decision == "verified":
        message = "Your " + doc["doc_type"] + " was verified."
    else:
        message = "Your " + doc["doc_type"] + " was rejected. Remarks: " + remarks
    execute(
        "INSERT INTO notifications (student_id, document_id, message) VALUES (%s, %s, %s)",
        (doc["student_id"], doc_id, message[:300]),
    )

    return jsonify(message="Document marked as " + decision)
