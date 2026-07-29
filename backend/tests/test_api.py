import os
import io
import json
import pytest
from fastapi.testclient import TestClient

def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["ollama_connected"] is False

def test_list_files_empty(client):
    response = client.get("/files")
    assert response.status_code == 200
    assert response.json() == []

def test_upload_and_chat_lifecycle(client):
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dummy_pdf_path = os.path.join(base_dir, "dummy.pdf")
    
    # Upload PDF file
    with open(dummy_pdf_path, "rb") as f:
        response = client.post(
            "/upload",
            files={"files": ("dummy.pdf", f, "application/pdf")}
        )
    assert response.status_code == 200
    assert response.json()["files"] == ["dummy.pdf"]
    
    # Check files list
    response = client.get("/files")
    assert response.status_code == 200
    assert "dummy.pdf" in response.json()
    
    # Chat query
    chat_payload = {
        "question": "what is in the dummy document?",
        "model": "qwen2.5-coder:1.5b",
        "k": 2
    }
    
    response = client.post("/chat", json=chat_payload)
    assert response.status_code == 200
    
    content = response.text
    assert "data: {" in content
    assert "sources" in content
    assert "dummy.pdf" in content
    assert "[DONE]" in content
    
    # Parse SSE text chunks
    full_text = ""
    for line in content.split("\n"):
        line = line.strip()
        if line.startswith("data: ") and not line.endswith("[DONE]"):
            try:
                payload = json.loads(line[6:])
                if "text" in payload:
                    full_text += payload["text"]
            except Exception:
                pass
                
    assert "Demo Mode Active" in full_text

def test_clear_all(client):
    response = client.delete("/clear")
    assert response.status_code == 200
    assert "cleared successfully" in response.json()["message"]
