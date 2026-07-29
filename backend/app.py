import os
import shutil
import json
from typing import List
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.pdf_loader import load_and_split_pdf
from services.retriever import add_documents_to_index, search_index, clear_vectorstore
from services.llm import stream_chat_response, check_ollama_status

app = FastAPI(title="PDF RAG Chatbot Backend")

# Enable CORS to allow the React frontend to communicate with it
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

class ChatRequest(BaseModel):
    question: str
    k: int = 4
    search_type: str = "similarity"  # "similarity" or "mmr"
    fetch_k: int = 20
    model: str = "qwen2.5-coder:1.5b"

@app.get("/health")
def health_check():
    """
    Returns API health status and Ollama availability.
    """
    return {
        "status": "ok",
        "ollama_connected": check_ollama_status()
    }

@app.get("/files")
def list_files():
    """
    Lists all uploaded and indexed PDF files.
    """
    if not os.path.exists(UPLOAD_DIR):
        return []
    return [f for f in os.listdir(UPLOAD_DIR) if f.lower().endswith(".pdf")]

@app.post("/upload")
def upload_files(files: List[UploadFile] = File(...)):
    """
    Uploads list of PDF files, parses them, and adds them to FAISS vectorstore.
    """
    uploaded_files = []
    for file in files:
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files are supported.")
            
        file_path = os.path.join(UPLOAD_DIR, file.filename)
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Load and split PDF
            chunks = load_and_split_pdf(file_path)
            
            # Add to index
            add_documents_to_index(chunks)
            uploaded_files.append(file.filename)
        except Exception as e:
            if os.path.exists(file_path):
                os.remove(file_path)
            raise HTTPException(status_code=500, detail=f"Failed to process {file.filename}: {str(e)}")
            
    return {"message": "Files processed successfully", "files": uploaded_files}


@app.post("/chat")
def chat(request: ChatRequest):
    """
    Performs retrieval and streams the LLM response.
    First yields the sources retrieved, then yields the tokens of the answer.
    """
    try:
        # Retrieve relevant chunks from the FAISS database
        docs = search_index(
            query=request.question,
            k=request.k,
            search_type=request.search_type,
            fetch_k=request.fetch_k
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Vector retrieval failed: {str(e)}")
        
    sources = []
    context_chunks = []
    for doc in docs:
        page = doc.metadata.get("page", 0) + 1
        filename = doc.metadata.get("filename", "Unknown Document")
        sources.append({
            "page": page,
            "filename": filename,
            "content": doc.page_content
        })
        context_chunks.append(doc.page_content)
        
    context = "\n\n".join(context_chunks)
    
    def sse_generator():
        # Step 1: Send sources metadata first
        yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
        
        # Step 2: Stream answer tokens
        for sse_msg in stream_chat_response(context, request.question, request.model):
            yield sse_msg
            
    return StreamingResponse(sse_generator(), media_type="text/event-stream")

@app.delete("/clear")
def clear_all():
    """
    Clears all uploaded documents and resets the FAISS database.
    """
    clear_vectorstore()
    if os.path.exists(UPLOAD_DIR):
        for f in os.listdir(UPLOAD_DIR):
            file_path = os.path.join(UPLOAD_DIR, f)
            if os.path.isfile(file_path):
                os.remove(file_path)
    return {"message": "Database and uploads cleared successfully"}
