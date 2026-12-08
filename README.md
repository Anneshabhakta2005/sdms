# CampusDocs — Simple Student Document Management System

A small Flask website for a college project:
- Students submit documents without creating an account.
- Uploaded files are stored in a local `data/uploads/` folder.
- SQLite stores student details and document metadata.
- The office can see submissions and change status at `/admin`.
- Three fictional demo records are inserted automatically on first run.

## Run locally (Windows / VS Code)

1. Install Python 3.10+.
2. Open a terminal in this folder.
3. Create and activate a virtual environment:

   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

4. Install dependencies:

   ```powershell
   pip install -r requirements.txt
   ```

5. Start the website:

   ```powershell
   python app.py
   ```

6. Open `http://127.0.0.1:5000` for student upload.
7. Open `http://127.0.0.1:5000/admin` for the admin dashboard.

No MySQL setup is required. SQLite creates its database automatically.

## Deploy on Render

1. Create a GitHub repository and upload the contents of this project folder.
2. In Render, choose **New → Blueprint** and connect the repository. Render reads `render.yaml`.
   Alternatively, create a Web Service with:
   - Build command: `pip install -r requirements.txt`
   - Start command: `gunicorn app:app`
3. Attach a persistent disk mounted at `/var/data` (the included Blueprint requests a 1 GB disk on a paid disk-capable plan).
4. Set these environment variables if configuring the service manually:
   - `DATA_DIR=/var/data`
   - `UPLOAD_FOLDER=/var/data/uploads`
   - `DATABASE_PATH=/var/data/sdms.db`
   - `SECRET_KEY` to a long random value
5. Deploy. Open the Render service URL.

### Important Render storage note
The app stores uploads and SQLite database files on disk. A normal ephemeral web-service filesystem can be reset during redeploy/restart. A persistent disk is required to keep uploaded files and the SQLite database. Render persistent disks may require a paid plan and are attached to a single service instance.

## Important privacy warning

The `/admin` dashboard is deliberately open without login, as requested. Anyone who knows or discovers the URL can see student names, email addresses, document metadata, and open uploaded files. This is suitable only for a classroom demo with fictional/sample data. Do not upload real IDs, mark sheets, certificates, addresses, or other private documents unless you add administrator authentication and suitable access controls.

## File limits and allowed formats

Maximum upload size: 10 MB. Allowed: PDF, PNG, JPG, JPEG, DOC, DOCX.

## Project structure

```text
SDMS_Simple/
├── app.py
├── requirements.txt
├── render.yaml
├── README.md
├── templates/
│   ├── base.html
│   ├── index.html
│   └── admin.html
├── static/
│   └── style.css
└── data/              # created automatically; database and uploads live here
```

Demo records are metadata-only; they do not include real document files.
