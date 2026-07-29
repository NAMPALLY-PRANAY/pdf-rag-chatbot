import React from "react";
import { Sparkles, User, FileText } from "lucide-react";

export default function Message({ message, onSourceClick }) {
  const isUser = message.sender === "user";

  /**
   * Basic markdown formatter that renders bold text (**bold**) 
   * and lists (* item) natively into safe DOM elements.
   */
  const formatMessageText = (text) => {
    if (!text) return "";
    
    const lines = text.split("\n");
    const elements = [];
    let listBuffer = [];
    let inList = false;

    const renderBoldText = (str) => {
      return str.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    };

    lines.forEach((line, index) => {
      const match = line.match(/^[\*\-\u2022]\s+(.*)/);
      if (match) {
        if (!inList) {
          inList = true;
          listBuffer = [];
        }
        listBuffer.push(renderBoldText(match[1]));
      } else {
        if (inList) {
          elements.push(
            <ul key={`list-${index}`}>
              {listBuffer.map((item, idx) => (
                <li key={idx} dangerouslySetInnerHTML={{ __html: item }} />
              ))}
            </ul>
          );
          inList = false;
        }

        if (line.trim()) {
          elements.push(
            <p key={`para-${index}`} dangerouslySetInnerHTML={{ __html: renderBoldText(line) }} />
          );
        }
      }
    });

    if (inList) {
      elements.push(
        <ul key="list-end">
          {listBuffer.map((item, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: item }} />
          ))}
        </ul>
      );
    }

    return elements;
  };

  return (
    <div className={`message-card ${isUser ? "user" : "assistant"}`}>
      <div className="avatar">
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>
      <div className="message-content-wrapper">
        <div className="message-bubble">
          {isUser ? <p>{message.text}</p> : formatMessageText(message.text)}
        </div>
        
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="sources-list">
            <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", alignSelf: "center", marginRight: "0.25rem" }}>
              Sources:
            </span>
            {message.sources.map((src, idx) => (
              <button
                key={idx}
                className="source-badge"
                onClick={() => onSourceClick(src)}
              >
                <FileText size={10} />
                <span>
                  {src.filename} (P. {src.page})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
