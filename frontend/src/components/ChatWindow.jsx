import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, MessageSquare } from "lucide-react";
import Message from "./Message";
import { api } from "../services/api";

export default function ChatWindow({ files, settings, onSourceClick, backendConnected, ollamaConnected }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to latest messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading || !backendConnected) return;

    const userQuestion = input.trim();
    setInput("");

    // Add user message
    const userMsg = { sender: "user", text: userQuestion };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    // Prepare container for assistant message chunks
    const assistantMsgPlaceholder = {
      sender: "assistant",
      text: "",
      sources: [],
    };

    setMessages((prev) => [...prev, assistantMsgPlaceholder]);

    // Stream from backend
    await api.streamChat({
      question: userQuestion,
      k: settings.k,
      searchType: settings.searchType,
      fetchK: settings.fetchK,
      model: settings.model,
      onSources: (sources) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg && lastMsg.sender === "assistant") {
            lastMsg.sources = sources;
          }
          return updated;
        });
      },
      onChunk: (chunk) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg && lastMsg.sender === "assistant") {
            lastMsg.text += chunk;
          }
          return updated;
        });
      },
      onError: (err) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg && lastMsg.sender === "assistant") {
            lastMsg.text = `Error generating response: ${err.message || err}`;
          }
          return updated;
        });
        setLoading(false);
      },
      onDone: () => {
        setLoading(false);
      },
    });
  };

  return (
    <div className="chat-section">
      <div className="chat-header">
        <h1>Retrieval-Augmented Chat</h1>
        <div className="model-badge">
          <span className={`dot ${ollamaConnected && settings.model !== "demo-mock" ? "online" : "warning"}`}></span>
          <span>
            {settings.model === "demo-mock"
              ? "Demo / Mock Mode"
              : settings.model}
          </span>
        </div>
      </div>

      {!backendConnected && (
        <div className="connection-warning-banner">
          <span>⚠️ Backend API Server is offline. Please launch the backend server using the docker-compose or local terminal command.</span>
        </div>
      )}
      
      {backendConnected && !ollamaConnected && settings.model !== "demo-mock" && (
        <div className="connection-warning-banner info">
          <span>ℹ️ Local Ollama LLM service is offline. Running in Demo / Mock Mode.</span>
        </div>
      )}

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <MessageSquare size={24} />
            </div>
            <h3>RAG PDF Chatbot</h3>
            {!backendConnected ? (
              <p style={{ color: "var(--error)" }}>
                Unable to connect to the backend server. Please verify the server is running on port 8001.
              </p>
            ) : files.length === 0 ? (
              <p>
                To get started, drag and drop one or more PDF files in the sidebar
                to index them into the local FAISS vector store.
              </p>
            ) : (
              <p>
                Ask a question about the indexed document(s) in the input bar below. The chatbot will retrieve context and answer using your local Ollama LLM.
              </p>
            )}
          </div>
        ) : (
          messages.map((msg, idx) => (
            <Message key={idx} message={msg} onSourceClick={onSourceClick} />
          ))
        )}

        {loading && messages[messages.length - 1]?.text === "" && (
          <div className="message-card assistant">
            <div className="avatar">
              <Sparkles size={16} />
            </div>
            <div className="message-bubble">
              <div className="typing-indicator">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <form onSubmit={handleSubmit} className="input-wrapper">
          <input
            type="text"
            className="chat-input"
            placeholder={
              !backendConnected
                ? "Backend offline. Check connections..."
                : files.length === 0
                ? "Upload a PDF to start asking questions..."
                : "Ask a question about the documents..."
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!backendConnected || files.length === 0 || loading}
          />
          <button
            type="submit"
            className="send-button"
            disabled={!input.trim() || !backendConnected || files.length === 0 || loading}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}

