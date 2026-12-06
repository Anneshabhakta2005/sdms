// VerifierDashboard.jsx - the verifier sees documents that wait for a decision and decides.
import { useEffect, useState } from "react";
import { getPending, decide, openFile } from "../api";
import { formatDate, formatSize } from "../utils";
import StatusBadge from "../components/StatusBadge";
import useModal from "../components/useModal";

export default function VerifierDashboard() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);   // the document being reviewed
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();

  function load() {
    getPending()
      .then(setPending)
      .catch((e) => show("error", "Error", e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleView() {
    try {
      await openFile(selected.id);
    } catch (error) {
      show("error", "Cannot open file", error.message);
    }
  }

  async function handleDecision(decision) {
    if (decision === "rejected" && !remarks.trim()) {
      return show("error", "Remarks needed", "Remarks are required when rejecting a document.");
    }
    setBusy(true);
    try {
      const data = await decide(selected.id, decision, remarks.trim());
      show(data.warning ? "warning" : "success", "Saved", data.message);
      setSelected(null);
      setRemarks("");
      load();
    } catch (error) {
      show("error", "Could not save", error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Documents waiting for verification</h1>

      {loading ? (
        <div className="empty">Loading...</div>
      ) : pending.length === 0 ? (
        <div className="empty">No documents are waiting. Good work!</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Student</th><th>Roll No.</th><th>Course</th><th>Type</th><th>File</th><th>Status</th><th>Uploaded</th><th></th></tr>
            </thead>
            <tbody>
              {pending.map((d) => (
                <tr key={d.id}>
                  <td>{d.id}</td><td>{d.full_name}</td><td>{d.roll_no}</td><td>{d.course}</td>
                  <td>{d.doc_type}</td><td>{d.file_name}</td>
                  <td><StatusBadge status={d.status} /></td><td>{formatDate(d.uploaded_at)}</td>
                  <td><button className="btn btn-small" onClick={() => { setSelected(d); setRemarks(""); }}>Review</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ----- review box ----- */}
      {selected && (
        <div className="review-box">
          <h2>Review document {selected.id}</h2>
          <dl className="details">
            <dt>Student</dt><dd>{selected.full_name} (Roll {selected.roll_no}, ID {selected.student_id})</dd>
            <dt>Course</dt><dd>{selected.course}, semester {selected.semester}</dd>
            <dt>Document</dt><dd>{selected.doc_type} - {selected.file_name} ({formatSize(selected.file_size)})</dd>
          </dl>
          <button className="btn btn-secondary" onClick={handleView}>View the file</button>

          <label>Remarks (required if you reject)</label>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Example: Image is not clear, please upload again." />

          <div className="form-buttons">
            <button className="btn btn-success" disabled={busy} onClick={() => handleDecision("verified")}>Verified</button>
            <button className="btn btn-danger" disabled={busy} onClick={() => handleDecision("rejected")}>Rejected</button>
            <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
      )}
      {element}
    </>
  );
}
