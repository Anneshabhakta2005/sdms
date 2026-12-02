# Upload, list, view/download, and resubmit documents (Student side).

import os
from datetime import datetime

from flask import Blueprint, request, jsonify, g, Response

from db import fetch_all, fetch_one, execute
from auth_utils import MAX_FILE_SIZE, role_required, login_required

document_bp = Blueprint("documents", __name__)

DOC_TYPES = ["Mark Sheet", "Certificate", "ID Proof", "Address Proof", "Other"]


def get_extension(file_name):
    # "photo.JPG" -> "jpg"
    if "." not in file_name:
        return ""
    return file_name.rsplit(".", 1)[1].lower()


def check_basic_rules(file_name, file_bytes):
    # Returns (status_code, message) if there is a problem, or None if all is fine.
    if len(file_bytes) == 0:
        return 400, "The file is empty."
    if len(file_bytes) > MAX_FILE_SIZE:
        return 413, "File is too big. Maximum size is 5 MB."
    if get_extension(file_name) not in ("pdf", "jpg", "jpeg"):
        return 400, "Only PDF and JPG files are allowed."
    return None


def check_real_type(file_name, file_bytes):
    # Look at the first bytes of the file to find the REAL type.
    # Returns (is_valid, message, mime_type)
    if get_extension(file_name) == "pdf":
        if file_bytes.startswith(b"%PDF"):             # every PDF starts with %PDF
            return True, "File is a valid PDF.", "application/pdf"
        return False, "File name says PDF but the content is not a real PDF.", "application/pdf"
    else:
        if file_bytes.startswith(b"\xff\xd8\xff"):     # every JPG starts with these 3 bytes
            return True, "File is a valid JPG image.", "image/jpeg"
        return False, "File name says JPG but the content is not a real JPG.", "image/jpeg"


# ---------------- UPLOAD ----------------
@document_bp.route("/documents", methods=["POST"])
@role_required("student")
def upload_document():
    doc_type = request.form.get("doc_type", "").strip()
    uploaded_file = request.files.get("file")

    if doc_type not in DOC_TYPES:
        return jsonify(message="Please choose a valid document type"), 400
    if uploaded_file is None or uploaded_file.filename == "":
        return jsonify(message="Please choose a file"), 400

    file_name = os.path.basename(uploaded_file.filename)[:200]
    file_bytes = uploaded_file.read()  # read the whole file as bytes

    problem = check_basic_rules(file_name, file_bytes)
    if problem is not None:
        return jsonify(message=problem[1]), problem[0]

    is_valid, reason, mime_type = check_real_type(file_name, file_bytes)
    validation_status = "Valid" if is_valid else "Not Valid"
    status = "valid" if is_valid else "not_valid"

    new_id = execute(
        "INSERT INTO documents (student_id, doc_type, file_name, mime_type, file_data, file_size, "
        "validation_status, validation_message, status) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
        (g.user_id, doc_type, file_name, mime_type, file_bytes, len(file_bytes),
         validation_status, reason, status),
    )

    if is_valid:
        message = "Document uploaded successfully. It is waiting for verification."
    else:
        message = "Document uploaded but it is NOT valid: " + reason + " Please upload a correct file."
    return jsonify(message=message, document_id=new_id, status=status), 201


# ---------------- OWN LIST ----------------
@document_bp.route("/documents", methods=["GET"])
@role_required("student")
def my_documents():
    rows = fetch_all(
        "SELECT d.id, d.doc_type, d.file_name, d.file_size, d.validation_status, "
        "d.validation_message, d.status, d.remarks, d.verified_at, d.uploaded_at, "
        "v.full_name AS verified_by_name "
        "FROM documents d LEFT JOIN staff v ON v.id = d.verified_by "
        "WHERE d.student_id = %s ORDER BY d.uploaded_at DESC",
        (g.user_id,),
    )
    return jsonify(documents=rows)


# ---------------- VIEW / DOWNLOAD FILE ----------------
@document_bp.route("/documents/<int:doc_id>/file", methods=["GET"])
@login_required
def get_file(doc_id):
    if g.role == "student":
        # A student can only open his OWN document
        doc = fetch_one(
            "SELECT file_name, mime_type, file_data FROM documents WHERE id = %s AND student_id = %s",
            (doc_id, g.user_id),
        )
    else:
        # Verifier and Admin can open any document
        doc = fetch_one(
            "SELECT file_name, mime_type, file_data FROM documents WHERE id = %s", (doc_id,)
        )

    # Same message for "does not exist" and "belongs to someone else"
    if doc is None:
        return jsonify(message="Document not found"), 404

    safe_name = doc["file_name"].replace('"', "").encode("ascii", "ignore").decode() or "document"
    return Response(
        doc["file_data"],
        mimetype=doc["mime_type"],
        headers={
            "Content-Disposition": f'inline; filename="{safe_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


# ---------------- RESUBMIT (correction) ----------------
@document_bp.route("/documents/<int:doc_id>/resubmit", methods=["PUT"])
@role_required("student")
def resubmit_document(doc_id):
    doc = fetch_one(
        "SELECT id, status FROM documents WHERE id = %s AND student_id = %s",
        (doc_id, g.user_id),
    )
    if doc is None:
        return jsonify(message="Document not found"), 404
    if doc["status"] not in ("rejected", "not_valid"):
        return jsonify(message="Only a rejected or not valid document can be re-submitted"), 409

    uploaded_file = request.files.get("file")
    if uploaded_file is None or uploaded_file.filename == "":
        return jsonify(message="Please choose a file"), 400

    file_name = os.path.basename(uploaded_file.filename)[:200]
    file_bytes = uploaded_file.read()

    problem = check_basic_rules(file_name, file_bytes)
    if problem is not None:
        return jsonify(message=problem[1]), problem[0]

    is_valid, reason, mime_type = check_real_type(file_name, file_bytes)
    if not is_valid:
        return jsonify(message=reason), 400

    # The new file becomes the current file. Old remarks and verifier are cleared.
    execute(
        "UPDATE documents SET file_name = %s, mime_type = %s, file_data = %s, file_size = %s, "
        "validation_status = 'Valid', validation_message = %s, status = 'resubmitted', "
        "remarks = NULL, verified_by = NULL, verified_at = NULL, uploaded_at = %s "
        "WHERE id = %s",
        (file_name, mime_type, file_bytes, len(file_bytes), reason, datetime.now(), doc_id),
    )
    return jsonify(message="Document re-submitted successfully. It is waiting for verification.")
