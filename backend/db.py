# db.py - connects to MySQL and gives two small helper functions.
import os
import ssl
import pymysql
from pymysql.cursors import DictCursor
from dotenv import load_dotenv

load_dotenv()  # read the .env file


def get_connection():
    """Open a new connection to MySQL."""
    settings = dict(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "sdms"),
        charset="utf8mb4",
        cursorclass=DictCursor,   # rows come back as dictionaries
        autocommit=True,
    )
    # Some cloud databases need a secure connection
    if os.getenv("DB_SSL", "false").lower() == "true":
        settings["ssl_ca"] = ssl.get_default_verify_paths().cafile or "/etc/ssl/certs/ca-certificates.crt"
    return pymysql.connect(**settings)


def query(sql, params=(), one=False):
    """Run a SELECT. Returns one row (or None) if one=True, else a list of rows."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)          # %s placeholders keep us safe from SQL injection
            return cur.fetchone() if one else cur.fetchall()
    finally:
        conn.close()


def execute(sql, params=()):
    """Run INSERT / UPDATE / DELETE. Returns the id of the new row (for INSERT)."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.lastrowid
    finally:
        conn.close()


def clean(rows):
    """Make rows ready for JSON: dates become text like 2026-12-02T10:30:00Z (UTC)."""
    from datetime import datetime
    single = isinstance(rows, dict)
    items = [rows] if single else rows
    out = []
    for row in items:
        new_row = {}
        for key, value in row.items():
            new_row[key] = value.isoformat() + "Z" if isinstance(value, datetime) else value
        out.append(new_row)
    return out[0] if single else out
