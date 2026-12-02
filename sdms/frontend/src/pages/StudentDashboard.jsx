// Student home page: a quick summary and links.

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Modal from "../components/Modal";
import { getUser, getMyDocuments, getNotifications } from "../api";

function StudentDashboard() {
  const user = getUser();
  const [documents, setDocuments] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");

  // Load data once when the page opens
  useEffect(() => {
    async function loadData() {
      try {
        const docData = await getMyDocuments();
        setDocuments(docData.documents);
        const noteData = await getNotifications();
        setUnread(noteData.unread_count);
      } catch (err) {
        setError(err.message);
      }
    }
    loadData();
  }, []);

  // Count the documents by status
  let waiting = 0;
  let verified = 0;
  let needAction = 0;
  for (const doc of documents) {
    if (doc.status === "verified") verified++;
    else if (doc.status === "rejected" || doc.status === "not_valid") needAction++;
    else waiting++;
  }

  return (
    <div>
      <div className="card">
        <h2>Welcome, {user.full_name}</h2>
        <p className="muted">Roll No: {user.roll_no} | Student ID: {user.student_id} | {user.course}, Semester {user.semester}</p>
        <div className="button-row">
          <Link to="/student/upload" className="btn">Upload a document</Link>
          <Link to="/student/documents" className="btn btn-secondary">My documents</Link>
          <Link to="/student/notifications" className="btn btn-secondary">Notifications ({unread} unread)</Link>
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><div className="stat-number">{documents.length}</div><div className="muted">Total documents</div></div>
        <div className="card stat"><div className="stat-number">{waiting}</div><div className="muted">Waiting for check</div></div>
        <div className="card stat"><div className="stat-number">{verified}</div><div className="muted">Verified</div></div>
        <div className="card stat"><div className="stat-number">{needAction}</div><div className="muted">Need your correction</div></div>
      </div>

      {error && <Modal title="Error" type="error" onClose={() => setError("")}>{error}</Modal>}
    </div>
  );
}

export default StudentDashboard;
