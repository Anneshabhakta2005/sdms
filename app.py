import os
import sqlite3
import uuid
from datetime import datetime
from pathlib import Path
from flask import Flask, render_template, request, redirect, url_for, flash, send_from_directory, abort
from werkzeug.utils import secure_filename

ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("DATA_DIR", ROOT / "data"))
UPLOAD_DIR = Path(os.environ.get("UPLOAD_FOLDER", DATA_DIR / "uploads"))
DB_PATH = Path(os.environ.get("DATABASE_PATH", DATA_DIR / "sdms.db"))
ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "doc", "docx"}
MAX_MB = 10

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "change-this-for-deployment")
app.config["MAX_CONTENT_LENGTH"] = MAX_MB * 1024 * 1024

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_name TEXT NOT NULL,
                student_id TEXT NOT NULL,
                email TEXT NOT NULL,
                document_type TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                notes TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Pending',
                uploaded_at TEXT NOT NULL
            )
        """)
        count = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
        if count == 0:
            demo = [
                ("Aarav Das", "STU1001", "aarav.demo@example.com", "Mark Sheet",
                 "demo_marksheet.pdf", "", "Sample record only — no real file attached", "Pending", "2026-12-01 10:30"),
                ("Mira Sen", "STU1002", "mira.demo@example.com", "Certificate",
                 "demo_certificate.pdf", "", "Sample record only — no real file attached", "Reviewed", "2026-12-02 12:15"),
                ("Kabir Roy", "STU1003", "kabir.demo@example.com", "ID Proof",
                 "demo_id_proof.pdf", "", "Sample record only — no real file attached", "Pending", "2026-12-03 09:00"),
            ]
            conn.executemany("""
                INSERT INTO documents
                (student_name, student_id, email, document_type, original_filename,
                 stored_filename, notes, status, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, demo)

init_db()

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/upload", methods=["POST"])
def upload():
    name = request.form.get("student_name", "").strip()
    student_id = request.form.get("student_id", "").strip()
    email = request.form.get("email", "").strip()
    doc_type = request.form.get("document_type", "").strip()
    notes = request.form.get("notes", "").strip()
    file = request.files.get("document")

    if not all([name, student_id, email, doc_type]) or not file or not file.filename:
        flash("Please complete all required fields and choose a document.", "error")
        return redirect(url_for("index"))
    if not allowed_file(file.filename):
        flash("Allowed formats: PDF, PNG, JPG, JPEG, DOC and DOCX.", "error")
        return redirect(url_for("index"))

    original = secure_filename(file.filename)
    stored = f"{uuid.uuid4().hex}_{original}"
    file.save(UPLOAD_DIR / stored)

    with db() as conn:
        conn.execute("""
            INSERT INTO documents
            (student_name, student_id, email, document_type, original_filename,
             stored_filename, notes, status, uploaded_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
        """, (name, student_id, email, doc_type, original, stored, notes,
              datetime.now().strftime("%Y-%m-%d %H:%M")))

    flash("Document uploaded successfully. Your submission is now pending review.", "success")
    return redirect(url_for("index"))

@app.route("/admin")
def admin():
    with db() as conn:
        docs = conn.execute("SELECT * FROM documents ORDER BY id DESC").fetchall()
        total = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
        pending = conn.execute("SELECT COUNT(*) FROM documents WHERE status='Pending'").fetchone()[0]
    return render_template("admin.html", documents=docs, total=total, pending=pending)

@app.route("/admin/status/<int:doc_id>", methods=["POST"])
def update_status(doc_id):
    status = request.form.get("status")
    if status not in {"Pending", "Reviewed", "Rejected"}:
        abort(400)
    with db() as conn:
        conn.execute("UPDATE documents SET status=? WHERE id=?", (status, doc_id))
    flash("Document status updated.", "success")
    return redirect(url_for("admin"))

@app.route("/admin/file/<int:doc_id>")
def document_file(doc_id):
    with db() as conn:
        record = conn.execute("SELECT stored_filename, original_filename FROM documents WHERE id=?", (doc_id,)).fetchone()
    if not record or not record["stored_filename"]:
        abort(404)
    path = UPLOAD_DIR / record["stored_filename"]
    if not path.is_file():
        abort(404)
    return send_from_directory(UPLOAD_DIR, record["stored_filename"],
                               as_attachment=False, download_name=record["original_filename"])

@app.errorhandler(413)
def too_large(_error):
    flash(f"File is too large. Maximum size is {MAX_MB} MB.", "error")
    return redirect(url_for("index"))

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
