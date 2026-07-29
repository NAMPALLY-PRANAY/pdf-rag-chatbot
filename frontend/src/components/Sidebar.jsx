import React from "react";
import { Database, FileText, Settings, Trash2, Cpu } from "lucide-react";
import UploadPDF from "./UploadPDF";
import { api } from "../services/api";

export default function Sidebar({
  files,
  onUploadSuccess,
  settings,
  setSettings,
  onClearSuccess,
  backendConnected,
  ollamaConnected,
}) {
  const handleClear = async () => {
    if (window.confirm("Are you sure you want to clear the vector database and all uploaded files?")) {
      try {
        await api.clearDatabase();
        onClearSuccess();
      } catch (err) {
        alert("Failed to clear database: " + err.message);
      }
    }
  };

  const handleToggleSearchType = (type) => {
    setSettings((prev) => ({ ...prev, searchType: type }));
  };

  const handleSliderChange = (key, val) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <aside className="sidebar glass-panel">
      <div className="sidebar-header">
        <div className="logo" style={{ marginBottom: "1rem" }}>
          <div className="logo-icon">
            <Database size={18} />
          </div>
          <h2>PDF RAG Chatbot</h2>
        </div>
        
        <div className="status-container">
          <div className="status-item">
            <span className="status-label">Backend API:</span>
            <span className={`status-indicator ${backendConnected ? "online" : "offline"}`}></span>
            <span className="status-text">{backendConnected ? "Online" : "Offline"}</span>
          </div>
          <div className="status-item">
            <span className="status-label">Ollama LLM:</span>
            <span className={`status-indicator ${ollamaConnected ? "online" : "offline"}`}></span>
            <span className="status-text">{ollamaConnected ? "Online" : "Offline"}</span>
          </div>
        </div>
      </div>

      <div className="sidebar-content">
        {/* Upload Section */}
        <div>
          <div className="section-title">Upload Documents</div>
          <UploadPDF onUploadSuccess={onUploadSuccess} />
        </div>

        {/* File List */}
        <div>
          <div className="section-title">Indexed Documents ({files.length})</div>
          {files.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div className="file-list">
                {files.map((file, idx) => (
                  <div key={idx} className="file-item">
                    <FileText size={14} className="file-icon" />
                    <span className="file-name" title={file}>
                      {file}
                    </span>
                  </div>
                ))}
              </div>
              <button className="clear-btn" onClick={handleClear}>
                <Trash2 size={14} />
                Clear Database
              </button>
            </div>
          ) : (
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic" }}>
              No PDFs uploaded yet.
            </div>
          )}
        </div>

        {/* Retriever Settings */}
        <div className="settings-group">
          <div className="section-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Settings size={14} />
            Search settings
          </div>

          {/* Model Selection */}
          <div className="control-item">
            <div className="control-label-wrapper">
              <span className="control-label">Local LLM Model</span>
            </div>
            <select
              className="select-input"
              value={settings.model}
              onChange={(e) => setSettings((p) => ({ ...p, model: e.target.value }))}
            >
              <option value="demo-mock">Demo / Mock Mode</option>
              <option value="qwen2.5-coder:1.5b">Qwen 2.5 Coder (1.5B)</option>
              <option value="qwen2.5:7b">Qwen 2.5 (7B)</option>
              <option value="qwen2.5:1.5b">Qwen 2.5 (1.5B)</option>
              <option value="llama3:8b">Llama 3 (8B)</option>
            </select>
          </div>

          {/* Search Type (Similarity vs MMR) */}
          <div className="control-item">
            <span className="control-label">Search Strategy</span>
            <div className="toggle-group">
              <div
                className={`toggle-option ${settings.searchType === "similarity" ? "active" : ""}`}
                onClick={() => handleToggleSearchType("similarity")}
              >
                Similarity
              </div>
              <div
                className={`toggle-option ${settings.searchType === "mmr" ? "active" : ""}`}
                onClick={() => handleToggleSearchType("mmr")}
              >
                MMR
              </div>
            </div>
          </div>

          {/* Top K */}
          <div className="control-item">
            <div className="control-label-wrapper">
              <span className="control-label">Retrieve Top K</span>
              <span className="control-value">{settings.k}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={settings.k}
              className="slider"
              onChange={(e) => handleSliderChange("k", e.target.value)}
            />
          </div>

          {/* MMR Fetch K */}
          {settings.searchType === "mmr" && (
            <div className="control-item">
              <div className="control-label-wrapper">
                <span className="control-label">MMR Fetch K</span>
                <span className="control-value">{settings.fetchK}</span>
              </div>
              <input
                type="range"
                min="10"
                max="40"
                value={settings.fetchK}
                className="slider"
                onChange={(e) => handleSliderChange("fetchK", e.target.value)}
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
