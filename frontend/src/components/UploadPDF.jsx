import React, { useState, useRef } from "react";
import { UploadCloud } from "lucide-react";
import { api } from "../services/api";

export default function UploadPDF({ onUploadSuccess }) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const files = Array.from(e.dataTransfer.files).filter(
        (file) => file.type === "application/pdf"
      );
      if (files.length > 0) {
        await uploadFiles(files);
      } else {
        setError("Only PDF files are supported");
      }
    }
  };

  const handleChange = async (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const files = Array.from(e.target.files);
      await uploadFiles(files);
    }
  };

  const uploadFiles = async (files) => {
    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      await api.uploadPDFs(files, (pct) => setProgress(pct));
      onUploadSuccess();
    } catch (err) {
      setError(err.message || "Failed to upload files");
    } finally {
      setUploading(false);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  return (
    <div>
      <div
        className={`upload-container ${dragActive ? "drag-active" : ""}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="file-input"
          multiple
          accept=".pdf"
          onChange={handleChange}
          disabled={uploading}
        />
        
        <UploadCloud className="upload-icon" size={32} />
        
        <div className="upload-text">
          {uploading ? (
            <p>Uploading and indexing documents...</p>
          ) : (
            <p>
              Drag & drop PDFs here or <span>browse</span>
            </p>
          )}
        </div>
      </div>

      {uploading && (
        <div style={{ marginTop: "0.5rem" }}>
          <div className="progress-bar-container">
            <div
              className="progress-bar-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="progress-text">Indexing: {progress}%</span>
        </div>
      )}

      {error && (
        <div style={{ color: "var(--error)", fontSize: "0.75rem", marginTop: "0.5rem" }}>
          {error}
        </div>
      )}
    </div>
  );
}
