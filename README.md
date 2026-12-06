# Student Document Management System (SDMS)

A website where students upload their documents (mark sheet, certificates, ID proof...), a verifier checks them
and writes remarks, and the student can correct and resubmit. Admin sees totals and reports.

| Part | Technology | Folder |
|------|-----------|--------|
| Website (screens) | React (Vite) + plain CSS | `frontend/` |
| Server (logic) | Python Flask | `backend/` |
| Database | MySQL | `database/schema.sql` |

**Design:** blackish blue theme, square corners everywhere, simple layout.

---------------------------------------------------------------------

## 1. What the website can do

* **Register / Login** – a student logs in with an **11-digit Roll Number** or a **Student ID** and a password.
* **Password rule** – at least **8 characters** and at least **one special character** (`@ # $ ! ...`).
  If the rule is broken a **pop-up message** appears. The same rule is also checked on the server.
* **Change password** – for every user, with the same rule.
* **Upload** – PDF or JPG, maximum 5 MB. The server also checks the *real* content of the file
  (not only the name), so an empty or damaged file is marked **Not Valid**.
* **Verify** – the verifier opens the file and marks it **Verified** or **Rejected** (remarks are compulsory for a rejection).
* **Status and remarks** – the student sees the status of every document, can search by document ID,
  and can never open another student's document.
* **Correct and resubmit** – a rejected (or not valid) document can be replaced with a new file.
* **Notifications** – the student gets a message for every decision (with unread count).
* **Admin** – totals, add verifier accounts, report with filters (date, course, status), **CSV download** and **Print / Save as PDF**.
* Extra safety: account locks for 15 minutes after 5 wrong passwords, passwords are stored only as bcrypt hashes,
  login token expires after 2 hours, every page and every server route checks the role of the user.

## 2. Test logins (fake sample data from `schema.sql`)

| Role | Login (Roll No / Student ID / Staff ID) | Password |
|------|------------------------------------------|----------|
| Student | `13000124101` or `STU101` (Riya Sen) | `Riya@1234` |
| Student | `13000124102` or `STU102` (Karan Roy) | `Karan@1234` |
| Student | `13000124103` or `STU103` (Meera Das) | `Meera@1234` |
| Verifier | `VER001` | `Verify@123` |
| Admin | `ADM001` | `Admin@123` |

Staff members log in on the same Login page using their Staff ID.
**Change these passwords (or delete the sample users) before a real use.**

---------------------------------------------------------------------

## 3. Run it on your own computer

You need: **Node.js 18+**, **Python 3.10+**, and **MySQL** (or XAMPP / MariaDB).

### Step 1 – Create the database
Open a terminal in the project folder and run (type your MySQL password when asked):

```
mysql -u root -p -e "CREATE DATABASE sdms CHARACTER SET utf8mb4"
mysql -u root -p sdms < database/schema.sql
```
*(With XAMPP / phpMyAdmin: create a database named `sdms`, then use **Import** and choose `database/schema.sql`.)*

### Step 2 – Start the server (backend)
```
cd backend
python -m venv venv
venv\Scripts\activate          # Windows        (Mac/Linux:  source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # Windows        (Mac/Linux:  cp .env.example .env)
```
Open the new `.env` file and write your MySQL user and password (`DB_USER`, `DB_PASSWORD`), and a long random text for `JWT_SECRET`. Then:
```
python app.py
```
You should see the server running on port 5000. Opening http://localhost:5000 shows `SDMS server is running.`

### Step 3 – Start the website (frontend)
Open a **second** terminal:
```
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser and log in with a test account from the table above.

---------------------------------------------------------------------

## 4. Put it online (free)

GitHub Pages can only show the *website* files. The Python server and the MySQL database need other free places:

| Part | Where | 
|------|-------|
| Website | GitHub Pages |
| Server | Render (free web service) |
| Database | TiDB Cloud Starter (free, MySQL-compatible). Aiven's free MySQL closed to new users in Nov 2026 and Render's free database is Postgres only, so they do not fit this project |

### 4.1 Database
1. Create a free **TiDB Cloud Starter** cluster (it speaks MySQL). Write down the **host, port (4000), user, password**, and create a database named `sdms`.
2. Run `database/schema.sql` on it (their web console or: `mysql -h HOST -P PORT -u USER -p DATABASE < database/schema.sql`).
3. TiDB Cloud needs a secure connection – set `DB_SSL=true` and `DB_PORT=4000` in step 4.2. (Free plans change often – check the site's current free plan.)

### 4.2 Server on Render
1. Upload the whole project to a GitHub repository (see 4.3 first if you like).
2. On https://render.com choose **New > Web Service**, connect your repository and fill in:
   * **Root Directory:** `backend`
   * **Build Command:** `pip install -r requirements.txt`
   * **Start Command:** `gunicorn app:app`
3. Under **Environment** add these variables:

| Name | Value |
|------|-------|
| `PYTHON_VERSION` | `3.11.9` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | from your cloud database |
| `DB_SSL` | `true` (if your database needs it) |
| `JWT_SECRET` | a long random text |
| `FRONTEND_URL` | your GitHub Pages address, **only the first part**, e.g. `https://yourname.github.io` |

4. After Render finishes, copy the server address, for example `https://sdms-server.onrender.com`.

### 4.3 Website on GitHub Pages
1. Open `frontend/src/config.js` and replace `https://your-sdms-server.onrender.com` with **your Render address** (no slash at the end).
2. Create a repository on GitHub and upload the project (`git init`, `git add .`, `git commit`, `git push`) to the **main** branch.
3. In the repository open **Settings > Pages** and set **Source = GitHub Actions**.
4. The file `.github/workflows/deploy.yml` builds and publishes the website automatically. After about a minute the address is shown in **Settings > Pages**, usually `https://yourname.github.io/repository-name/`.
5. Make sure `FRONTEND_URL` on Render is `https://yourname.github.io` (this is what allows the website to talk to the server).

> **Good to know:** a free Render server goes to sleep when nobody uses it. The first request after a break can take about a minute – this is normal. Free hosting also deletes saved files, which is why uploaded documents are stored inside the database.

---------------------------------------------------------------------

## 5. How the code is organised (to help you understand it)

```
sdms/
├── database/schema.sql          tables + sample data
├── backend/                     Python Flask server
│   ├── app.py                   starts the server and connects all route files
│   ├── db.py                    connects to MySQL (query / execute helpers)
│   ├── auth_utils.py            password rule, bcrypt, login token, role checks
│   ├── make_hash.py             prints a bcrypt hash of any password
│   └── routes/
│       ├── auth_routes.py       register, login, change password, "me"
│       ├── document_routes.py   upload, list, open file, resubmit, file checks
│       ├── verifier_routes.py   pending list + Verified / Rejected decision
│       ├── notification_routes.py
│       └── admin_routes.py      totals, report filters, add verifier
└── frontend/                    React website
    └── src/
        ├── config.js            the server address (edit after deploying)
        ├── api.js               every call to the server
        ├── utils.js             rules (password, roll no ...) and small helpers
        ├── styles.css           the whole design
        ├── App.jsx              list of pages and who may open them
        ├── components/          Navbar, Modal (pop-up), side menu, status badge
        └── pages/               one file per page
```

**How one action travels:** a page (for example `UploadDocument.jsx`) checks the form, calls a function in `api.js`,
which sends the request to a route in `backend/routes/`, which checks the login token and the role, validates the data,
and reads or writes MySQL through `db.py`.

## 6. Common problems

| Problem | What to do |
|---------|-----------|
| "Cannot reach the server" in the browser | The backend is not running (or Render is still waking up – wait a minute). Check the address in `frontend/src/config.js`. |
| Browser console says *CORS error* | `FRONTEND_URL` in the backend `.env` / Render must be exactly the website address (no `/repo-name` and no slash at the end). |
| `Access denied for user` when the server starts | Wrong `DB_USER` / `DB_PASSWORD` in `.env`. |
| `Unknown database 'sdms'` | Run the `CREATE DATABASE sdms` command from Step 1. |
| Upload shows "Cannot reach the server" or "The database does not accept files this big" | MySQL (XAMPP) allows only small data packets. Use `DB_USER=root` in `.env` (the server then raises the limit by itself) or open `C:\xampp\mysql\bin\my.ini`, write `max_allowed_packet=16M` under `[mysqld]`, restart MySQL in XAMPP. Look at the server window for the real error text. |
| Blank page on GitHub Pages | Settings > Pages must use **GitHub Actions**; check the **Actions** tab for a red error. |
| Want a new password hash for the SQL file | `python make_hash.py "MyNewPass@1"` (inside `backend`) |

## 7. Ideas to extend later
Email notifications, "forgot password" by email, separate file storage for large numbers of documents,
automatic comparison with institute records, and a mobile app.
