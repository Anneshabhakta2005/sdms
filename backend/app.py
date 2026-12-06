# app.py - starts the Flask server and connects all the routes.
import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

load_dotenv()

from routes.auth_routes import auth_bp
from routes.document_routes import document_bp
from routes.verifier_routes import verifier_bp
from routes.admin_routes import admin_bp
from routes.notification_routes import notification_bp

app = Flask(__name__)

# Allow files a little bigger than 5 MB to reach our own check (so we can show a nice message).
app.config["MAX_CONTENT_LENGTH"] = 6 * 1024 * 1024

# Only our website is allowed to call this server.
allowed = [x.strip() for x in os.getenv("FRONTEND_URL", "http://localhost:5173").split(",") if x.strip()]
CORS(app, origins=allowed, allow_headers=["Content-Type", "Authorization"])

app.register_blueprint(auth_bp, url_prefix="/api")
app.register_blueprint(document_bp, url_prefix="/api")
app.register_blueprint(verifier_bp, url_prefix="/api")
app.register_blueprint(admin_bp, url_prefix="/api")
app.register_blueprint(notification_bp, url_prefix="/api")


@app.route("/")
def home():
    return jsonify({"message": "SDMS server is running."})


@app.errorhandler(413)
def too_big(error):
    return jsonify({"message": "File must be 5 MB or less."}), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify({"message": "Not found."}), 404


@app.errorhandler(500)
def server_error(error):
    return jsonify({"message": "Something went wrong on the server. Please try again."}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=True)
