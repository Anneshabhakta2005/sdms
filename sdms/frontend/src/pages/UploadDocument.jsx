// Student uploads a new document.

import { useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../components/Modal";
import { uploadDocument, checkFileInBrowser } from "../api";
import { DOC_TYPES } from "../config";

function UploadDocument() {
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0); // changing this key clears the file box
  const [popup, setPopup] = useState({ title: "", message: "", type: "info" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    // Check the file in the browser first
    const problem = checkFileInBrowser(file);
    if (problem !== "") {
      setPopup({ title: "Cannot upload", message: problem, type: "error" });
      return;
    }

    setLoading(true);
    try {
      const data = await uploadDocument(docType, file);
      // status "not_valid" means the file content is not a real PDF/JPG
      const isGood = data.status === "valid";
      setPopup({
        title: isGood ? "Upload confirmed" : "Document is not valid",
        message: data.message,
        type: isGood ? "success" : "error",
      });
      setFile(null);
      setFileInputKey(fileInputKey + 1);
    } catch (error) {
      setPopup({ title: "Upload failed", message: error.message, type: "error" });
    }
    setLoading(false);
  }

  return (
    <div className="card narrow">
      <h2>Upload a document</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="docType">Document type</label>
        <select id="docType" value={docType} onChange={(e) => setDocType(e.target.value)}>
          {DOC_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>

        <label htmlFor="file">File (PDF or JPG, maximum 5 MB)</label>
        <input
          key={fileInputKey}
          id="file"
          type="file"
          accept=".pdf,.jpg,.jpeg"
          onChange={(e) => setFile(e.target.files[0] || null)}
        />

        <button type="submit" className="btn full" disabled={loading}>
          {loading ? "Uploading..." : "Upload"}
        </button>
      </form>
      <p><Link to="/student/documents">Go to My Documents</Link></p>

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={() => setPopup({ title: "", message: "", type: "info" })}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default UploadDocument;
