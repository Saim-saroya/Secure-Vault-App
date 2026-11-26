import React, { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export default function DocumentVault() {
  const [docs, setDocs] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const fetchDocs = useCallback(async () => {
    try {
      const res = await axiosClient.get("/docs");
      setDocs(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load documents.");
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setError("");
    setStatus("");
    if (!selected) {
      setFile(null);
      return;
    }

    if (!ALLOWED_TYPES.has(selected.type)) {
      setError("Invalid file type! Only PDF, DOCX, JPG, and PNG allowed.");
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError("File size exceeds 5MB limit!");
      setFile(null);
      return;
    }

    setFile(selected);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please choose a valid file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setError("");
      setStatus("Encrypting & Uploading...");
      await axiosClient.post("/docs/upload", formData);
      setFile(null);
      setStatus("Document encrypted & saved successfully!");
      e.target.reset();
      await fetchDocs();
    } catch (err) {
      setStatus("");
      setError(err.response?.data?.message || "Document upload failed.");
    }
  };

  const handleDownload = async (id, originalName) => {
    try {
      const res = await axiosClient.get(`/docs/${id}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Document download failed.");
    }
  };

  return (
    <div className="vault-card">
      <h3>📄 Encrypted Document Vault</h3>
      {error && (
        <p className="error-text" style={{ color: "crimson" }}>
          {error}
        </p>
      )}
      {status && (
        <p className="success-text" style={{ color: "green" }}>
          {status}
        </p>
      )}

      <form onSubmit={handleUpload} className="vault-form">
        <input type="file" onChange={handleFileChange} required />
        <button type="submit" disabled={!file}>
          Encrypt & Upload (Max 5MB)
        </button>
      </form>

      <h4>Saved Encrypted Documents:</h4>
      {docs.length === 0 ? (
        <p>No documents uploaded yet.</p>
      ) : (
        <ul>
          {docs.map((doc) => (
            <li key={doc._id} className="vault-list-item">
              <strong>{doc.originalName}</strong> (
              {(doc.size / 1024).toFixed(1)} KB){" "}
              <button
                type="button"
                onClick={() => handleDownload(doc._id, doc.originalName)}
              >
                Decrypt & Download
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
