// Student sees all documents, status, remarks, and can re-submit rejected ones.

import { useState, useEffect } from "react";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import {
  getMyDocuments, openDocumentFile, resubmitDocument,
  checkFileInBrowser, formatDate, formatSize,
} from "../api";

function MyDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [popup, setPopup] = useState({ title: "", message: "", type: "info" });

  // The document the student is correcting right now (or null)
  const [correcting, setCorrecting] = useState(null);
  const [newFile, setNewFile] = useState(null);

  // The "open by ID" box
  const [openId, setOpenId] = useState("");

  async function loadDocuments() {
    try {
      const data = await getMyDocuments();
      setDocuments(data.documents);
    } catch (error) {
      setPopup({ title: "Error", message: error.message, type: "error" });
    }
    setLoading(false);
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function handleView(id) {
    try {
      await openDocumentFile(id);
    } catch (error) {
      setPopup({ title: "Cannot open", message: error.message, type: "error" }); // e.g. Document not found
    }
  }

  function handleOpenById() {
    if (!/^\d+$/.test(openId.trim())) {
      setPopup({ title: "Cannot open", message: "Document not found", type: "error" });
      return;
    }
    handleView(openId.trim());
  }

  async function handleResubmit() {
    const problem = checkFileInBrowser(newFile);
    if (problem !== "") {
      setPopup({ title: "Cannot upload", message: problem, type: "error" });
      return;
    }
    try {
      const data = await resubmitDocument(correcting.id, newFile);
      setPopup({ title: "Re-submitted", message: data.message, type: "success" });
      setCorrecting(null);
      setNewFile(null);
      loadDocuments(); // refresh the table
    } catch (error) {
      setPopup({ title: "Re-submit failed", message: error.message, type: "error" });
    }
  }

  return (
    <div>
      <div className="card">
        <h2>My documents</h2>
        {loading && <p className="muted">Loading...</p>}
        {!loading && documents.length === 0 && <p>You have not uploaded any document yet.</p>}

        {documents.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Type</th><th>File</th><th>Status</th>
                  <th>Remarks</th><th>Checked by</th><th>Uploaded</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.id}</td>
                    <td>{doc.doc_type}</td>
                    <td>{doc.file_name}<br /><span className="muted">{formatSize(doc.file_size)}</span></td>
                    <td>
                      <StatusBadge status={doc.status} />
                      {doc.status === "not_valid" && <div className="muted">{doc.validation_message}</div>}
                    </td>
                    <td>{doc.remarks || "-"}</td>
                    <td>{doc.verified_by_name ? doc.verified_by_name + " (" + formatDate(doc.verified_at) + ")" : "-"}</td>
                    <td>{formatDate(doc.uploaded_at)}</td>
                    <td>
                      <div className="button-row">
                        <button className="btn btn-secondary" onClick={() => handleView(doc.id)}>View</button>
                        {(doc.status === "rejected" || doc.status === "not_valid") && (
                          <button className="btn" onClick={() => { setCorrecting(doc); setNewFile(null); }}>Correct</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Correction box (shown only after clicking Correct) */}
      {correcting && (
        <div className="card">
          <h3>Correct document #{correcting.id} ({correcting.doc_type})</h3>
          <p><strong>Remarks from the verifier:</strong> {correcting.remarks || correcting.validation_message}</p>
          <label htmlFor="newFile">Choose the corrected file (PDF or JPG, maximum 5 MB)</label>
          <input id="newFile" type="file" accept=".pdf,.jpg,.jpeg" onChange={(e) => setNewFile(e.target.files[0] || null)} />
          <div className="button-row">
            <button className="btn" onClick={handleResubmit}>Upload corrected file</button>
            <button className="btn btn-secondary" onClick={() => setCorrecting(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Open a document by its ID</h3>
        <div className="password-row">
          <input value={openId} onChange={(e) => setOpenId(e.target.value)} placeholder="Document ID, for example 1" inputMode="numeric" />
          <button className="btn btn-secondary" onClick={handleOpenById}>Open</button>
        </div>
      </div>

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={() => setPopup({ title: "", message: "", type: "info" })}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default MyDocuments;
