# Main file. Start it with:  python app.py   (or gunicorn app:app on Render)

import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

load_dotenv()  # must run before we read any environment variable

os.environ.setdefault("FRONTEND_URL", "http://localhost:5173")
os.environ.setdefault("JWT_SECRET", "local-development-only-secret")

from auth_utils import MAX_FILE_SIZE
from routes.auth_routes import auth_bp
from routes.document_routes import document_bp
from routes.verifier_routes import verifier_bp
from routes.admin_routes import admin_bp
from routes.notification_routes import notification_bp

app = Flask(__name__)

# Limit the size of an upload. We add 100 KB because the request also
# carries the form fields. The exact 5 MB check is done again in the route.
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE + 100 * 1024

# Only our own website may call this server.
CORS(app, origins=[os.getenv("FRONTEND_URL")])

# Connect each feature file. All URLs start with /api
app.register_blueprint(auth_bp, url_prefix="/api")
app.register_blueprint(document_bp, url_prefix="/api")
app.register_blueprint(verifier_bp, url_prefix="/api")
app.register_blueprint(admin_bp, url_prefix="/api")
app.register_blueprint(notification_bp, url_prefix="/api")


@app.route("/")
def home():
    return jsonify(message="SDMS server is running")


# ---------- Error replies (always JSON) ----------
@app.errorhandler(413)
def file_too_big(error):
    return jsonify(message="File is too big. Maximum size is 5 MB."), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify(message="Not found"), 404


@app.errorhandler(405)
def wrong_method(error):
    return jsonify(message="Method not allowed"), 405


@app.errorhandler(500)
def server_error(error):
    return jsonify(message="Something went wrong on the server"), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
