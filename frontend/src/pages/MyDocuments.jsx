// MyDocuments.jsx - all documents of the student with status and remarks.
// The student can also search by document ID and resubmit a rejected / not valid document.
import { useEffect, useState } from "react";
import { getMyDocuments, getDocument, resubmitDocument, openFile } from "../api";
import { checkFile, formatDate, formatSize } from "../utils";
import StatusBadge from "../components/StatusBadge";
import useModal from "../components/useModal";

export default function MyDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchId, setSearchId] = useState("");
  const [found, setFound] = useState(null);          // result of the search
  const [resubmitFor, setResubmitFor] = useState(null); // the document being corrected
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();

  function load() {
    getMyDocuments()
      .then(setDocuments)
      .catch((e) => show("error", "Error", e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleSearch(event) {
    event.preventDefault();
    setFound(null);
    if (!searchId.trim()) return show("error", "Search", "Please enter a document ID.");
    try {
      setFound(await getDocument(searchId.trim()));
    } catch (error) {
      show("error", error.status === 404 ? "Not found" : "Error", error.message);
    }
  }

  async function handleView(id) {
    try {
      await openFile(id);
    } catch (error) {
      show("error", "Cannot open file", error.message);
    }
  }

  async function handleResubmit(event) {
    event.preventDefault();
    const problem = checkFile(file);
    if (problem) return show("error", "Cannot resubmit", problem);
    const formData = new FormData();
    formData.append("file", file);
    setBusy(true);
    try {
      const data = await resubmitDocument(resubmitFor.id, formData);
      show("success", "Resubmitted", data.message);
      setResubmitFor(null);
      setFile(null);
      load();
    } catch (error) {
      show("error", "Resubmit failed", error.message);
    } finally {
      setBusy(false);
    }
  }

  const canCorrect = (d) => d.status === "rejected" || d.status === "not_valid";

  return (
    <>
      <h1>My Documents</h1>

      {/* ----- search by document ID ----- */}
      <div className="card">
        <form onSubmit={handleSearch} className="row-filters">
          <div>
            <label>Search by document ID</label>
            <input type="number" min="1" value={searchId} onChange={(e) => setSearchId(e.target.value)} />
          </div>
          <div><button className="btn" type="submit">Find</button></div>
        </form>
        {found && (
          <dl className="details" style={{ marginTop: 16 }}>
            <dt>Document ID</dt><dd>{found.id}</dd>
            <dt>Type</dt><dd>{found.doc_type}</dd>
            <dt>File</dt><dd>{found.file_name}</dd>
            <dt>Status</dt><dd><StatusBadge status={found.status} /></dd>
            <dt>Remarks</dt><dd>{found.remarks || "-"}</dd>
          </dl>
        )}
      </div>

      {/* ----- correction box ----- */}
      {resubmitFor && (
        <div className="card review-box">
          <h3>Correct and resubmit: document {resubmitFor.id} ({resubmitFor.doc_type})</h3>
          <p className="muted">Reason: {resubmitFor.remarks || resubmitFor.validation_message || "-"}</p>
          <form onSubmit={handleResubmit}>
            <label>New file (PDF or JPG, maximum 5 MB)</label>
            <input type="file" accept=".pdf,.jpg,.jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />
            <div className="form-buttons">
              <button className="btn" type="submit" disabled={busy}>{busy ? "Sending..." : "Resubmit"}</button>
              <button className="btn btn-secondary" type="button" onClick={() => setResubmitFor(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* ----- list ----- */}
      {loading ? (
        <div className="empty">Loading...</div>
      ) : documents.length === 0 ? (
        <div className="empty">You have not uploaded any document yet.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Type</th><th>File</th><th>Size</th><th>Status</th><th>Remarks</th><th>Uploaded</th><th>Action</th></tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td>{d.id}</td>
                  <td>{d.doc_type}</td>
                  <td>{d.file_name}</td>
                  <td>{formatSize(d.file_size)}</td>
                  <td><StatusBadge status={d.status} /></td>
                  <td>
                    {d.remarks || (d.status === "not_valid" ? d.validation_message : "-")}
                    {d.verified_by_name ? <div className="muted">by {d.verified_by_name}</div> : null}
                  </td>
                  <td>{formatDate(d.uploaded_at)}</td>
                  <td>
                    <button className="btn btn-secondary btn-small" onClick={() => handleView(d.id)}>View</button>{" "}
                    {canCorrect(d) && (
                      <button className="btn btn-small" onClick={() => { setResubmitFor(d); setFile(null); }}>
                        {d.status === "not_valid" ? "Re-upload" : "Resubmit"}
                      </button>
                    )}
                  </td>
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
