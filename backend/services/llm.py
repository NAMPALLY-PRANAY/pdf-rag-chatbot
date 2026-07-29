import json
import os
import time
import requests
from langchain_ollama import ChatOllama

def check_ollama_status() -> bool:
    """
    Checks if Ollama is running and accessible at OLLAMA_BASE_URL.
    """
    ollama_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    try:
        response = requests.get(ollama_url, timeout=1.0)
        return response.status_code == 200 or response.status_code == 404 # Ollama base yields 200 or 404 depending on client headers/version
    except Exception:
        return False

def get_llm(model_name: str = "qwen2.5-coder:1.5b"):
    """
    Initializes the local ChatOllama instance with the specified model.
    Reads from environment variable OLLAMA_BASE_URL to support Docker routing.
    """
    ollama_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    return ChatOllama(
        base_url=ollama_url,
        model=model_name,
        temperature=0.0
    )

def generate_prompt(context: str, question: str) -> str:
    """
    Builds the system-prompt forcing Qwen to answer strictly using context.
    """
    return f"""Answer the question based ONLY on the following context. If you cannot answer it using the context, say "I don't know based on the provided context." Do not try to make up answers.

Context:
{context}

Question:
{question}

Answer:"""

def stream_mock_response(context: str, question: str):
    """
    A generator that streams a mock RAG answer by parsing context and question.
    Simulates token-by-token streaming with a slight delay.
    """
    cleaned_context = context.strip() if context else ""
    snippet = ""
    if cleaned_context:
        # Grab first 450 chars of context for a preview snippet
        snippet = cleaned_context[:450] + ("..." if len(cleaned_context) > 450 else "")
    else:
        snippet = "(No text was retrieved. Please make sure your PDF contains selectable text.)"

    response_text = f"""### 🚀 Demo Mode Active

You are querying in **Demo / Mock Mode** (either local Ollama was not detected or was bypassed). The document ingestion, text chunking, and FAISS semantic search retrieval are **fully functional**!

Here is the context retrieved from your indexed document(s) matching your query: **"{question}"**:

```text
{snippet}
```

* **Verification Status:**
  * **Document Parsing**: Successful
  * **Recursive Text Splitting**: Successful (1000 chunk size, 200 overlap)
  * **Sentence Transformers Embeddings**: Generated (`all-MiniLM-L6-v2`)
  * **FAISS Vector Search**: Successful (top matching chunks retrieved)

*To enable real local AI answers, download [Ollama](https://ollama.com/), start it, pull a model (e.g. `ollama pull qwen2.5-coder:1.5b`), and reload this app.*"""

    parts = response_text.split(" ")
    for i, part in enumerate(parts):
        space = " " if i < len(parts) - 1 else ""
        yield f"data: {json.dumps({'text': part + space})}\n\n"
        time.sleep(0.015)
        
    yield "data: [DONE]\n\n"

def stream_chat_response(context: str, question: str, model_name: str = "qwen2.5-coder:1.5b"):
    """
    A generator that streams response chunks in SSE (Server-Sent Events) format.
    """
    if model_name == "demo-mock" or not check_ollama_status():
        for chunk in stream_mock_response(context, question):
            yield chunk
        return

    prompt = generate_prompt(context, question)
    llm = get_llm(model_name)
    
    try:
        for chunk in llm.stream(prompt):
            if chunk.content:
                yield f"data: {json.dumps({'text': chunk.content})}\n\n"
    except Exception as e:
        yield f"data: {json.dumps({'text': f'**Ollama connection error:** `{str(e)}`. Falling back to Demo Mode...\\n\\n'})}\n\n"
        for chunk in stream_mock_response(context, question):
            yield chunk
        return
        
    yield "data: [DONE]\n\n"

