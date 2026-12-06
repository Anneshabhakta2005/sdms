// StudentDashboard.jsx - a quick summary for the student.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyDocuments, getNotifications } from "../api";
import { getUser, formatDate } from "../utils";
import StatusBadge from "../components/StatusBadge";
import useModal from "../components/useModal";

export default function StudentDashboard() {
  const user = getUser();
  const [documents, setDocuments] = useState([]);
  const [unread, setUnread] = useState(0);
  const { show, element } = useModal();

  useEffect(() => {
    getMyDocuments().then(setDocuments).catch((e) => show("error", "Error", e.message));
    getNotifications().then((d) => setUnread(d.unread)).catch(() => {});
  }, []);

  // count documents by status
  const count = (...statuses) => documents.filter((d) => statuses.includes(d.status)).length;

  return (
    <>
      <h1>Welcome, {user.name}</h1>
      <p className="muted">Roll Number: {user.roll_no} &nbsp;|&nbsp; Student ID: {user.student_id}</p>

      <div className="grid">
        <div className="stat"><div className="number">{documents.length}</div><div className="label">Total documents</div></div>
        <div className="stat"><div className="number">{count("valid", "resubmitted", "uploaded")}</div><div className="label">Waiting for verification</div></div>
        <div className="stat"><div className="number">{count("verified")}</div><div className="label">Verified</div></div>
        <div className="stat"><div className="number">{count("rejected", "not_valid")}</div><div className="label">Need correction</div></div>
        <div className="stat"><div className="number">{unread}</div><div className="label">Unread notifications</div></div>
      </div>

      <div className="form-buttons" style={{ marginBottom: 18 }}>
        <Link className="btn" to="/upload">Upload a document</Link>
        <Link className="btn btn-secondary" to="/documents">See all my documents</Link>
      </div>

      <h2>Recent documents</h2>
      {documents.length === 0 ? (
        <div className="empty">You have not uploaded any document yet.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Type</th><th>File</th><th>Status</th><th>Uploaded</th></tr></thead>
            <tbody>
              {documents.slice(0, 5).map((d) => (
                <tr key={d.id}>
                  <td>{d.id}</td><td>{d.doc_type}</td><td>{d.file_name}</td>
                  <td><StatusBadge status={d.status} /></td><td>{formatDate(d.uploaded_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {element}
    </>
  );
}
