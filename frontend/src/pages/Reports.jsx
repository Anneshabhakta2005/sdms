// Reports.jsx - the admin filters the documents and downloads or prints the result.
import { useEffect, useState } from "react";
import { getReport } from "../api";
import { COURSES, STATUS_LABELS, formatDate } from "../utils";
import StatusBadge from "../components/StatusBadge";
import useModal from "../components/useModal";

// Turns the rows into text for a CSV file (opens in Excel)
function makeCsv(rows) {
  const head = ["ID", "Student", "Roll No", "Student ID", "Course", "Semester", "Document type", "File", "Status", "Remarks", "Verified by", "Uploaded"];
  const lines = rows.map((r) => [
    r.id, r.full_name, r.roll_no, r.student_id, r.course, r.semester, r.doc_type, r.file_name,
    STATUS_LABELS[r.status], r.remarks || "", r.verified_by_name || "", formatDate(r.uploaded_at),
  ]);
  return [head, ...lines]
    .map((line) => line.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(","))
    .join("\n");
}

export default function Reports() {
  const [filters, setFilters] = useState({ from: "", to: "", course: "", status: "" });
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();

  async function run() {
    setBusy(true);
    try {
      setRows(await getReport(filters));
    } catch (error) {
      show("error", "Error", error.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => { run(); }, []);   // show everything when the page opens

  function downloadCsv() {
    const blob = new Blob([makeCsv(rows)], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "sdms_report.csv";
    link.click();
  }

  const set = (name) => (e) => setFilters({ ...filters, [name]: e.target.value });

  return (
    <>
      <h1>Reports</h1>
      <div className="card no-print">
        <div className="row-filters">
          <div><label>From date</label><input type="date" value={filters.from} onChange={set("from")} /></div>
          <div><label>To date</label><input type="date" value={filters.to} onChange={set("to")} /></div>
          <div>
            <label>Course</label>
            <select value={filters.course} onChange={set("course")}>
              <option value="">All courses</option>
              {COURSES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label>Status</label>
            <select value={filters.status} onChange={set("status")}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
        <div className="form-buttons">
          <button className="btn" onClick={run} disabled={busy}>{busy ? "Loading..." : "Show report"}</button>
          <button className="btn btn-secondary" onClick={downloadCsv} disabled={rows.length === 0}>Download CSV</button>
          <button className="btn btn-secondary" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </div>

      <p className="muted">{rows.length} record(s) found</p>
      {rows.length === 0 ? (
        <div className="empty">No records match these filters.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Student</th><th>Roll No.</th><th>Course</th><th>Type</th><th>File</th><th>Status</th><th>Remarks</th><th>Verified by</th><th>Uploaded</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td><td>{r.full_name}</td><td>{r.roll_no}</td><td>{r.course}</td><td>{r.doc_type}</td><td>{r.file_name}</td>
                  <td><StatusBadge status={r.status} /></td><td>{r.remarks || "-"}</td><td>{r.verified_by_name || "-"}</td><td>{formatDate(r.uploaded_at)}</td>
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
