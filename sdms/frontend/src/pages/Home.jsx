// The first page of the website.

import { Link } from "react-router-dom";
import { getUser, homePathFor } from "../api";

function Home() {
  const user = getUser();

  return (
    <div className="card">
      <h1>Student Document Management System</h1>
      <p>
        Upload your mark sheet, certificate, ID proof and address proof, and follow
        the verification status of each document in one place.
      </p>

      {/* Different buttons for logged-in and not-logged-in users */}
      {user ? (
        <Link to={homePathFor(user.role)} className="btn">Go to my dashboard</Link>
      ) : (
        <div className="button-row">
          <Link to="/login" className="btn">Login</Link>
          <Link to="/register" className="btn btn-secondary">Register as a student</Link>
        </div>
      )}

      <h3>How it works</h3>
      <ol>
        <li>A student registers and logs in.</li>
        <li>The student uploads a PDF or JPG document (maximum 5 MB).</li>
        <li>A verifier checks the document and marks it Verified or Rejected.</li>
        <li>If a document is rejected, the student reads the remarks and uploads a corrected file.</li>
      </ol>
    </div>
  );
}

export default Home;
