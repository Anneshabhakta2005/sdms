// Admin report: filters, table, CSV download, and Print.

import { useState, useEffect } from "react";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { getAdminDocuments, formatDate } from "../api";
import { STATUS_LABELS } from "../config";

// Make one CSV cell safe: wrap in quotes, double any quote inside,
// and stop spreadsheet formulas (text starting with = + - @).
function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

function Reports() {
  const [filters, setFilters] = useState({ date_from: "", date_to: "", course: "", status: "" });
  const [documents, setDocuments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport(currentFilters) {
    setLoading(true);
    try {
      const data = await getAdminDocuments(currentFilters);
      setDocuments(data.documents);
      setCourses(data.courses);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  // Load the full report when the page opens
  useEffect(() => {
    loadReport(filters);
  }, []);

  function handleChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  function handleSearch(event) {
    event.preventDefault();
    loadReport(filters);
  }

  function handleClear() {
    const empty = { date_from: "", date_to: "", course: "", status: "" };
    setFilters(empty);
    loadReport(empty);
  }

  // Build the CSV text in the browser and download it
  function handleDownloadCsv() {
    const header = [
      "Document ID", "Student Name", "Roll No", "Course", "Document Type", "File Name",
      "Status", "Remarks", "Uploaded At", "Verified By", "Verified At",
    ];
    const lines = [header.map(csvCell).join(",")];

    for (const doc of documents) {
      const row = [
        doc.id, doc.full_name, doc.roll_no, doc.course, doc.doc_type, doc.file_name,
        STATUS_LABELS[doc.status] || doc.status, doc.remarks,
        formatDate(doc.uploaded_at), doc.verified_by_name, doc.verified_at ? formatDate(doc.verified_at) : "",
      ];
      lines.push(row.map(csvCell).join(","));
    }

    // "\uFEFF" helps Excel read the file correctly
    const csvText = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sdms-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="card no-print">
        <h2>Reports</h2>
        <form onSubmit={handleSearch}>
          <div className="filter-grid">
            <div>
              <label htmlFor="date_from">From date</label>
              <input id="date_from" name="date_from" type="date" value={filters.date_from} onChange={handleChange} />
            </div>
            <div>
              <label htmlFor="date_to">To date</label>
              <input id="date_to" name="date_to" type="date" value={filters.date_to} onChange={handleChange} />
            </div>
            <div>
              <label htmlFor="course">Course</label>
              <select id="course" name="course" value={filters.course} onChange={handleChange}>
                <option value="">All courses</option>
                {courses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status">Status</label>
              <select id="status" name="status" value={filters.status} onChange={handleChange}>
                <option value="">All statuses</option>
                {Object.keys(STATUS_LABELS).map((key) => (
                  <option key={key} value={key}>{STATUS_LABELS[key]}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="button-row">
            <button type="submit" className="btn">Show report</button>
            <button type="button" className="btn btn-secondary" onClick={handleClear}>Clear filters</button>
            <button type="button" className="btn btn-secondary" onClick={handleDownloadCsv} disabled={documents.length === 0}>Download CSV</button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>Print / Save as PDF</button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3>Documents ({documents.length})</h3>
        {loading && <p className="muted">Loading...</p>}
        {!loading && documents.length === 0 && <p>No documents match these filters.</p>}

        {documents.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Student</th><th>Roll No</th><th>Course</th><th>Type</th>
                  <th>Status</th><th>Remarks</th><th>Uploaded</th><th>Verified by</th>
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
                    <td><StatusBadge status={doc.status} /></td>
                    <td>{doc.remarks || "-"}</td>
                    <td>{formatDate(doc.uploaded_at)}</td>
                    <td>{doc.verified_by_name || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {error && <Modal title="Error" type="error" onClose={() => setError("")}>{error}</Modal>}
    </div>
  );
}

export default Reports;
