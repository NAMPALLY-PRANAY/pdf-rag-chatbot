import React from "react";
import { X, FileText } from "lucide-react";

export default function SourcePanel({ activeSource, onClose }) {
  if (!activeSource) return null;

  return (
    <div className="source-panel-drawer glass-panel">
      <div className="source-panel-header">
        <h3>
          <FileText size={18} style={{ color: "var(--accent-secondary)" }} />
          Retrieved Citation
        </h3>
        <button className="close-drawer-btn" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      
      <div className="source-panel-content">
        <div className="source-card">
          <div className="source-card-header">
            <span className="source-card-docname" title={activeSource.filename}>
              {activeSource.filename}
            </span>
            <span className="source-card-page">
              Page {activeSource.page}
            </span>
          </div>
          <div className="source-card-text">
            {activeSource.content}
          </div>
        </div>
        
        <div style={{ padding: "0.5rem", borderRadius: "8px", background: "rgba(255, 255, 255, 0.02)", border: "1px solid var(--border-color)" }}>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: "1.4" }}>
            This chunk of text was retrieved from the FAISS vector index using semantic similarity/MMR matching. The local LLM utilized this content to answer the user question.
          </p>
        </div>
      </div>
    </div>
  );
}
