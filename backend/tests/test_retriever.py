import os
from services.retriever import add_documents_to_index, search_index, clear_vectorstore
from langchain_core.documents import Document

def test_faiss_lifecycle():
    chunks = [
        Document(page_content="The quick brown fox jumps over the lazy dog", metadata={"filename": "test.pdf", "page": 0}),
        Document(page_content="FastAPI is a modern web framework for Python", metadata={"filename": "test.pdf", "page": 1})
    ]
    
    # Query when empty
    results = search_index("FastAPI")
    assert len(results) == 0
    
    # Index document chunks
    add_documents_to_index(chunks)
    
    # Search index
    results = search_index("FastAPI", k=1)
    assert len(results) == 1
    assert "FastAPI" in results[0].page_content
    assert results[0].metadata["filename"] == "test.pdf"
    
    # Clear vectorstore
    clear_vectorstore()
    results = search_index("FastAPI")
    assert len(results) == 0
