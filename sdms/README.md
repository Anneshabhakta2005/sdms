# Student Document Management System (SDMS)

Students register, log in, upload documents (mark sheet, certificate, ID proof, address proof)
and track the status. A Verifier marks each document Verified or Rejected with remarks.
An Admin sees reports and adds Verifiers.

* Frontend: React + Vite (GitHub Pages)
* Backend: Python Flask (Render)
* Database: MySQL (Railway / Aiven / TiDB Cloud). Files are saved inside MySQL (LONGBLOB).

## Folder map

```
sdms/
  frontend/   the React website
  backend/    the Flask server (routes/ has one file per feature)
  database/   schema.sql (tables + fake seed data)
  .github/workflows/deploy.yml   builds and publishes the website
```

## Test logins (from the seed data)

| Role     | Login ID                     | Password     |
|----------|------------------------------|--------------|
| Admin    | ADMIN001                     | Admin@123    |
| Verifier | VER001                       | Verify@123   |
| Student  | 13000124138 or STU1001       | Student@123  |
| Student  | 13000124139 or STU1002       | Student@123  |
| Student  | 13000124140 or STU1003       | Student@123  |

Want your own seed passwords? Run `python make_hash.py` inside the `backend` folder.
It asks for a password and prints a bcrypt hash that you can paste into `schema.sql`.

---

## Step 1. Create a free MySQL database and run schema.sql

1. Make a free MySQL database on Railway, Aiven or TiDB Cloud.
2. Write down: host, port, user, password, database name.
   (If the host says SSL is required, you will set `DB_SSL=true` in step 2.)
3. Open the database in any MySQL tool (MySQL Workbench, DBeaver, or the host's web console).
4. Open `database/schema.sql`, copy everything, and run it in YOUR database.
   You should now see 4 tables: students, staff, documents, notifications.

Note: uploaded files are saved in MySQL, so the server needs `max_allowed_packet` of at least 6 MB.
Most hosts already allow this. If an upload fails with "packet too large", raise it to 16 MB.

## Step 2. Run the backend on your computer

You need Python 3.11. Open a terminal in the `backend` folder:

```
cd backend
python -m venv venv
```

Activate the virtual environment:

* Windows:  `venv\Scripts\activate`
* Mac/Linux: `source venv/bin/activate`

Then:

```
pip install -r requirements.txt
```

Copy `.env.example` to `.env` (Windows: `copy .env.example .env`) and fill in your database
details and a long random `JWT_SECRET`. For local testing keep `FRONTEND_URL=http://localhost:5173`.

Start the server:

```
python app.py
```

Open http://localhost:5000 in the browser. You should see `{"message": "SDMS server is running"}`.

## Step 3. Run the frontend on your computer

You need Node.js 18 or newer. Open a second terminal in the `frontend` folder:

```
cd frontend
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173/YOUR-REPO-NAME/).
(The address includes the `base` from `vite.config.js`. For local testing you may also change
`base` to `"/"`, but remember to set it back before you push.)

`src/config.js` already points to `http://localhost:5000`, so the site talks to your local server.

## Step 4. Deploy the backend on Render

1. Push the project to GitHub first (see step 6), or connect the repo you already have.
2. On https://render.com choose **New > Web Service** and select your repository.
3. Fill in:
   * Root Directory: `backend`
   * Runtime: Python 3
   * Build Command: `pip install -r requirements.txt`
   * Start Command: `gunicorn app:app`
   * Instance type: Free
4. Add these Environment Variables:
   `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `FRONTEND_URL`
   (and `DB_SSL=true` if your database needs SSL).
   For now put `FRONTEND_URL` = `https://YOUR-USERNAME.github.io` (you fix it in step 7 if needed).
   Also add `PYTHON_VERSION` = `3.11.9` so Render uses Python 3.11.
5. Click **Create Web Service**. When it is live you get an address like
   `https://sdms-backend.onrender.com`.

## Step 5. Put the Render address in the frontend

Open `frontend/src/config.js` and change:

```js
export const API_URL = "https://sdms-backend.onrender.com";
```

(No slash at the end.)

Also open `frontend/vite.config.js` and set `base` to your repo name, for example `"/sdms/"`.

## Step 6. Push to GitHub and turn on GitHub Pages

```
git init
git add .
git commit -m "SDMS first version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
git push -u origin main
```

Then on GitHub: **Settings > Pages > Source: GitHub Actions**.
Go to the **Actions** tab. The "Deploy frontend to GitHub Pages" job runs and publishes the site at
`https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/`.

## Step 7. Allow your website in the backend (CORS)

On Render open your service > Environment and set

```
FRONTEND_URL=https://YOUR-USERNAME.github.io
```

Use only the address up to `.github.io`. Do NOT add the repo name or a slash at the end.
Save. Render restarts the server.

## Step 8. Test the logins

Open your GitHub Pages address and log in with the test logins in the table above
(Admin, Verifier, and a student by Roll Number and by Student ID).

## Step 9. About the free Render server

The free Render server goes to sleep when nobody uses it. The first request after a sleep can take
about 1 minute. If the first login says "Cannot reach the server", wait a little and try again.

---

## Manual test checklist

Tick each line when it works.

- [ ] Login with an 11-digit Roll Number (13000124138).
- [ ] Login with a Student ID (STU1001).
- [ ] Wrong password shows the popup "Invalid Roll Number/Student ID or password".
- [ ] 5 wrong passwords in a row lock the student account for 15 minutes.
- [ ] Register with a password with NO special character: popup shows the password rule.
- [ ] Register with a password shorter than 8 characters: popup shows the password rule.
- [ ] Register with Password and Confirm Password different: popup "Passwords do not match".
- [ ] Register with a Roll Number that already exists (13000124138): popup says it is already registered.
- [ ] Upload a PDF: confirmation popup, status becomes Valid.
- [ ] Upload a JPG: confirmation popup.
- [ ] Upload an .exe file: error popup (only PDF and JPG).
- [ ] Upload an 8 MB file: error popup (too big).
- [ ] Rename a text file to fake.pdf and upload it: it is saved as Not Valid with a reason.
- [ ] Verifier presses Rejected without remarks: popup asks for remarks.
- [ ] Verifier rejects with remarks: the student sees the remarks and a notification.
- [ ] Student corrects the rejected document: status becomes Resubmitted and the verifier sees it again.
- [ ] Student opens another student's document ID (use "Open a document by its ID"): popup "Document not found".
- [ ] Student opens an ID that does not exist: popup "Document not found".
- [ ] Change password: works, and the new password is accepted at the next login.
- [ ] Change password to the same old password: popup says it cannot be the same.
- [ ] Logout button in the top bar returns to the login page.
- [ ] Admin report: filter by date, course and status shows the right rows.
- [ ] Admin report: Download CSV opens in Excel with the same rows.
- [ ] Admin report: Print / Save as PDF shows only the table (no top bar, no buttons).
- [ ] Admin adds a new Verifier and that Verifier can log in.

## Common problems

* **CORS error in the browser console**: `FRONTEND_URL` on Render is wrong. It must be exactly
  `https://YOUR-USERNAME.github.io` (no repo name, no slash).
* **Blank page on GitHub Pages**: `base` in `frontend/vite.config.js` must be `"/YOUR-REPO-NAME/"`.
* **Cannot connect to MySQL**: check the `DB_*` values. If your host needs SSL add `DB_SSL=true`.
* **"Cannot reach the server"**: the free Render server may be waking up. Wait 1 minute and retry.
