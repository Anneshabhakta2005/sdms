// Home.jsx - the first page of the website.
import { Link } from "react-router-dom";
import { getUser, homePathFor } from "../utils";

export default function Home() {
  const user = getUser();
  return (
    <>
      <section className="hero">
        <h1>Student Document Management System</h1>
        <p>
          Upload your documents online, see whether they are accepted, read the remarks when something must be
          corrected, and send the corrected file again. No more queues at the office.
        </p>
        {user ? (
          <Link className="btn" to={homePathFor(user.role)}>Go to my dashboard</Link>
        ) : (
          <div className="form-buttons">
            <Link className="btn" to="/login">Login</Link>
            <Link className="btn btn-secondary" to="/register">Register</Link>
          </div>
        )}
      </section>

      <section className="features">
        <div className="card">
          <h3>1. Upload</h3>
          <p className="muted">Upload PDF or JPG files up to 5 MB. The system checks every file at once.</p>
        </div>
        <div className="card">
          <h3>2. Verification</h3>
          <p className="muted">A verifier checks each document and marks it Verified or Rejected, with remarks.</p>
        </div>
        <div className="card">
          <h3>3. Track and correct</h3>
          <p className="muted">See the status of every document, get notifications, and resubmit a corrected file.</p>
        </div>
      </section>
    </>
  );
}
