// Verifier: list of pending documents, view them, mark Verified or Rejected.

import { useState, useEffect } from "react";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { getPendingDocuments, openDocumentFile, decideDocument, formatDate, formatSize } from "../api";

function VerifierDashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [popup, setPopup] = useState({ title: "", message: "", type: "info" });

  // The document being rejected right now (shows the remarks box)
  const [rejecting, setRejecting] = useState(null);
  const [remarks, setRemarks] = useState("");

  async function loadPending() {
    try {
      const data = await getPendingDocuments();
      setDocuments(data.documents);
    } catch (error) {
      setPopup({ title: "Error", message: error.message, type: "error" });
    }
    setLoading(false);
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function handleView(id) {
    try {
      await openDocumentFile(id);
    } catch (error) {
      setPopup({ title: "Cannot open", message: error.message, type: "error" });
    }
  }

  // Send the decision to the server
  async function sendDecision(id, decision, remarkText) {
    try {
      const data = await decideDocument(id, decision, remarkText);
      setPopup({ title: "Saved", message: data.message, type: "success" });
      setRejecting(null);
      setRemarks("");
      loadPending(); // refresh the list
    } catch (error) {
      setPopup({ title: "Cannot save", message: error.message, type: "error" });
    }
  }

  function handleReject() {
    // Remarks are required when rejecting
    if (remarks.trim() === "") {
      setPopup({ title: "Remarks needed", message: "Please write remarks before rejecting a document.", type: "error" });
      return;
    }
    sendDecision(rejecting.id, "rejected", remarks.trim());
  }

  return (
    <div>
      <div className="card">
        <h2>Pending documents</h2>
        {loading && <p className="muted">Loading...</p>}
        {!loading && documents.length === 0 && <p>No documents are waiting for verification.</p>}

        {documents.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Student</th><th>Roll No</th><th>Course</th>
                  <th>Type</th><th>File</th><th>Status</th><th>Uploaded</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.id}</td>
                    <td>{doc.full_name}</td>
                    <td>{doc.roll_no}</td>
                    <td>{doc.course}</td>
                    <td>{doc.doc_type}</td>
                    <td>{doc.file_name}<br /><span className="muted">{formatSize(doc.file_size)}</span></td>
                    <td><StatusBadge status={doc.status} /></td>
                    <td>{formatDate(doc.uploaded_at)}</td>
                    <td>
                      <div className="button-row">
                        <button className="btn btn-secondary" onClick={() => handleView(doc.id)}>View</button>
                        <button className="btn btn-success" onClick={() => sendDecision(doc.id, "verified", "")}>Verified</button>
                        <button className="btn btn-danger" onClick={() => { setRejecting(doc); setRemarks(""); }}>Rejected</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Remarks box (shown only after clicking Rejected) */}
      {rejecting && (
        <div className="card">
          <h3>Reject document #{rejecting.id} ({rejecting.doc_type} of {rejecting.full_name})</h3>
          <label htmlFor="remarks">Remarks (required)</label>
          <textarea id="remarks" rows={4} maxLength={500} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Tell the student what is wrong" />
          <div className="button-row">
            <button className="btn btn-danger" onClick={handleReject}>Confirm rejection</button>
            <button className="btn btn-secondary" onClick={() => setRejecting(null)}>Cancel</button>
          </div>
        </div>
      )}

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={() => setPopup({ title: "", message: "", type: "info" })}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default VerifierDashboard;
