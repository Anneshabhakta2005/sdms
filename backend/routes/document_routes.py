# routes/document_routes.py - upload, list, open, and resubmit documents (student side).
import os
from flask import Blueprint, request, jsonify, g, Response

from db import query, execute, clean
from auth_utils import login_required, role_required, utc_now

document_bp = Blueprint("documents", __name__)

DOC_TYPES = ["Mark Sheet", "Certificate", "ID Proof", "Address Proof", "Other"]
ALLOWED_EXTENSIONS = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}
MAX_SIZE = 5 * 1024 * 1024   # 5 MB


def bad(message, code=400):
    return jsonify({"message": message}), code


def check_file(file):
    """
    Look at an uploaded file.
    Returns (error, ext, data, is_valid, message)
      error    : text if the file must be refused (wrong format / too big), else None
      is_valid : True if the file content looks like a real, complete PDF or JPG
      message  : reason when is_valid is False
    """
    name = file.filename or ""
    ext = os.path.splitext(name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        return "Only PDF and JPG files are allowed.", ext, b"", False, ""
    data = file.read()
    if len(data) > MAX_SIZE:
        return "File must be 5 MB or less.", ext, b"", False, ""

    # --- validation: look at the real content (first and last bytes) ---
    if len(data) == 0:
        return None, ext, data, False, "Incomplete document: the file is empty."
    if ext == ".pdf":
        if not data.startswith(b"%PDF"):
            return None, ext, data, False, "File is corrupted: it is not a real PDF."
        if b"%%EOF" not in data[-1024:]:
            return None, ext, data, False, "File is incomplete or corrupted (PDF is cut off)."
    else:  # jpg / jpeg
        if not data.startswith(b"\xff\xd8\xff"):
            return None, ext, data, False, "File is corrupted: it is not a real JPG."
        if not data.rstrip(b"\x00").endswith(b"\xff\xd9"):
            return None, ext, data, False, "File is incomplete or corrupted (JPG is cut off)."
    return None, ext, data, True, "File is readable and complete."


LIST_COLUMNS = ("d.id, d.doc_type, d.file_name, d.file_size, d.validation_status, d.validation_message, "
                "d.status, d.remarks, d.verified_at, d.uploaded_at, s.full_name AS verified_by_name")


# ---------------------------------------------------------------- UPLOAD
@document_bp.route("/documents", methods=["POST"])
@login_required
@role_required("student")
def upload():
    doc_type = (request.form.get("doc_type") or "").strip()
    file = request.files.get("file")
    if not doc_type:
        return bad("Please select the document type.")
    if doc_type not in DOC_TYPES:
        return bad("Unknown document type.")
    if not file or not file.filename:
        return bad("Please choose a file.")

    error, ext, data, is_valid, message = check_file(file)
    if error:
        return bad(error, 413 if "5 MB" in error else 400)

    status = "valid" if is_valid else "not_valid"
    doc_id = execute(
        "INSERT INTO documents (student_id, doc_type, file_name, mime_type, file_data, file_size, "
        "validation_status, validation_message, status) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (g.user["id"], doc_type, file.filename[:200], ALLOWED_EXTENSIONS[ext], data, len(data),
         status, message, status),
    )
    if is_valid:
        return jsonify({"message": "Document uploaded successfully and is waiting for verification.",
                        "id": doc_id, "status": status}), 201
    return jsonify({"message": f"Document uploaded but marked Not Valid. {message} Please upload it again.",
                    "id": doc_id, "status": status}), 201


# ---------------------------------------------------------------- LIST MY DOCUMENTS
@document_bp.route("/documents", methods=["GET"])
@login_required
@role_required("student")
def my_documents():
    rows = query(
        f"SELECT {LIST_COLUMNS} FROM documents d LEFT JOIN staff s ON s.id = d.verified_by "
        "WHERE d.student_id = %s ORDER BY d.uploaded_at DESC, d.id DESC", (g.user["id"],))
    return jsonify(clean(rows))


# ---------------------------------------------------------------- ONE DOCUMENT (details)
@document_bp.route("/documents/<int:doc_id>", methods=["GET"])
@login_required
def one_document(doc_id):
    row = query(
        f"SELECT {LIST_COLUMNS}, d.student_id FROM documents d LEFT JOIN staff s ON s.id = d.verified_by "
        "WHERE d.id = %s", (doc_id,), one=True)
    if not row:
        return bad("Document not found.", 404)
    if g.user["role"] == "student" and row["student_id"] != g.user["id"]:
        return bad("Access denied. This document belongs to another student.", 403)
    return jsonify(clean(row))


# ---------------------------------------------------------------- OPEN THE FILE
@document_bp.route("/documents/<int:doc_id>/file", methods=["GET"])
@login_required
def document_file(doc_id):
    row = query("SELECT student_id, file_name, mime_type, file_data FROM documents WHERE id = %s", (doc_id,), one=True)
    if not row:
        return bad("Document not found.", 404)
    if g.user["role"] == "student" and row["student_id"] != g.user["id"]:
        return bad("Access denied. This document belongs to another student.", 403)
    if not row["file_data"]:
        return bad("Document file not available.", 404)
    return Response(row["file_data"], mimetype=row["mime_type"],
                    headers={"Content-Disposition": f'inline; filename="{row["file_name"]}"'})


# ---------------------------------------------------------------- RESUBMIT / RE-UPLOAD
@document_bp.route("/documents/<int:doc_id>/resubmit", methods=["PUT"])
@login_required
@role_required("student")
def resubmit(doc_id):
    row = query("SELECT student_id, status FROM documents WHERE id = %s", (doc_id,), one=True)
    if not row:
        return bad("Document not found.", 404)
    if row["student_id"] != g.user["id"]:
        return bad("Access denied. This document belongs to another student.", 403)
    if row["status"] == "verified":
        return bad("Verified documents cannot be changed or resubmitted.")
    if row["status"] not in ("rejected", "not_valid"):
        return bad("Only rejected or not valid documents can be resubmitted.")

    file = request.files.get("file")
    if not file or not file.filename:
        return bad("Please choose the corrected file.")
    error, ext, data, is_valid, message = check_file(file)
    if error:
        return bad(error, 413 if "5 MB" in error else 400)
    if not is_valid:                      # a bad new file never replaces the old record
        return bad(f"The new file was not accepted. {message}")

    execute(
        "UPDATE documents SET file_name=%s, mime_type=%s, file_data=%s, file_size=%s, validation_status='valid', "
        "validation_message=%s, status='resubmitted', remarks=NULL, verified_by=NULL, verified_at=NULL, "
        "uploaded_at=%s WHERE id=%s",
        (file.filename[:200], ALLOWED_EXTENSIONS[ext], data, len(data), message, utc_now(), doc_id))
    return jsonify({"message": "Document resubmitted. It is waiting for verification again.", "status": "resubmitted"})
