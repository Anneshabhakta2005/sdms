// UploadDocument.jsx - the student chooses a document type and a file, then uploads it.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { uploadDocument } from "../api";
import { DOC_TYPES, checkFile } from "../utils";
import useModal from "../components/useModal";

export default function UploadDocument() {
  const [docType, setDocType] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!docType) return show("error", "Document type", "Please select the document type.");
    const problem = checkFile(file);                  // wrong format / too big / no file
    if (problem) return show("error", "Cannot upload", problem);

    // files are sent as "form data", not as JSON
    const formData = new FormData();
    formData.append("doc_type", docType);
    formData.append("file", file);

    setBusy(true);
    try {
      const data = await uploadDocument(formData);
      const type = data.status === "valid" ? "success" : "warning";
      show(type, data.status === "valid" ? "Upload successful" : "Document is Not Valid", data.message, () => navigate("/documents"));
    } catch (error) {
      show("error", "Upload failed", error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Upload Document</h1>
      <div className="card" style={{ maxWidth: 560 }}>
        <form onSubmit={handleSubmit}>
          <label>Document type</label>
          <select value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="">-- Select --</option>
            {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>

          <label>File (PDF or JPG, maximum 5 MB)</label>
          <input type="file" accept=".pdf,.jpg,.jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />

          <div className="form-buttons">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Uploading..." : "Upload"}</button>
          </div>
        </form>
      </div>
      {element}
    </>
  );
}
