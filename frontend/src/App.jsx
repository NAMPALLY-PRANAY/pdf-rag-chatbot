import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import SourcePanel from "./components/SourcePanel";
import { api } from "./services/api";

export default function App() {
  const [files, setFiles] = useState([]);
  const [activeSource, setActiveSource] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [ollamaConnected, setOllamaConnected] = useState(false);
  const [settings, setSettings] = useState({
    model: "demo-mock",
    searchType: "similarity",
    k: 4,
    fetchK: 20,
  });

  const checkHealth = async () => {
    try {
      const health = await api.fetchHealth();
      setBackendConnected(true);
      setOllamaConnected(health.ollama_connected);
    } catch (err) {
      console.error("Failed to connect to backend:", err.message);
      setBackendConnected(false);
      setOllamaConnected(false);
    }
  };

  const refreshFiles = async () => {
    try {
      const list = await api.fetchFiles();
      setFiles(list);
    } catch (err) {
      console.error("Failed to load indexed file list", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await checkHealth();
      await refreshFiles();
    };
    init();

    // Poll health status every 5 seconds
    const interval = setInterval(checkHealth, 5000);
    return () => clearInterval(interval);
  }, []);

  // Sync default model selection based on Ollama connectivity
  useEffect(() => {
    if (ollamaConnected && settings.model === "demo-mock") {
      setSettings((prev) => ({ ...prev, model: "qwen2.5-coder:1.5b" }));
    } else if (!ollamaConnected && settings.model !== "demo-mock") {
      setSettings((prev) => ({ ...prev, model: "demo-mock" }));
    }
  }, [ollamaConnected]);

  const handleClearSuccess = () => {
    setFiles([]);
    setActiveSource(null);
  };

  return (
    <div className="app-container">
      <Sidebar
        files={files}
        onUploadSuccess={refreshFiles}
        settings={settings}
        setSettings={setSettings}
        onClearSuccess={handleClearSuccess}
        backendConnected={backendConnected}
        ollamaConnected={ollamaConnected}
      />
      
      <ChatWindow
        files={files}
        settings={settings}
        onSourceClick={(src) => setActiveSource(src)}
        backendConnected={backendConnected}
        ollamaConnected={ollamaConnected}
      />
      
      <SourcePanel
        activeSource={activeSource}
        onClose={() => setActiveSource(null)}
      />
    </div>
  );
}

