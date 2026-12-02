# Small helper file to talk to MySQL using plain SQL.

import os
import pymysql
from dotenv import load_dotenv

load_dotenv()  # read the .env file


def get_connection():
    # Open a new connection to MySQL.
    use_ssl = os.getenv("DB_SSL") == "true"
    return pymysql.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,  # rows come back like {"name": "Amit"}
        autocommit=True,                          # save changes immediately
        ssl={"fake_flag_to_enable_tls": True} if use_ssl else None,
    )


def fetch_all(sql, params=()):
    # Run a SELECT and return a list of rows.
    # The %s marks in the SQL are filled safely from params.
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()
    finally:
        conn.close()


def fetch_one(sql, params=()):
    # Run a SELECT and return only the first row (or None).
    rows = fetch_all(sql, params)
    if len(rows) == 0:
        return None
    return rows[0]


def execute(sql, params=()):
    # Run INSERT / UPDATE / DELETE. Returns the id of the new row (for INSERT).
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.lastrowid
    finally:
        conn.close()
