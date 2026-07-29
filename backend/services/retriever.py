import os
import shutil
from langchain_community.vectorstores import FAISS
from services.embeddings import get_embeddings

# Define paths relative to this service file
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VECTORSTORE_DIR = os.path.join(BASE_DIR, "vectorstore")

def add_documents_to_index(chunks):
    """
    Appends new chunks to the local FAISS vector store.
    Creates a new index if it doesn't already exist.
    """
    embeddings = get_embeddings()
    
    # Check if index files exist in vectorstore directory
    index_path = os.path.join(VECTORSTORE_DIR, "index.faiss")
    if os.path.exists(index_path):
        vectorstore = FAISS.load_local(
            VECTORSTORE_DIR,
            embeddings,
            allow_dangerous_deserialization=True
        )
        vectorstore.add_documents(chunks)
    else:
        vectorstore = FAISS.from_documents(chunks, embeddings)
        
    os.makedirs(VECTORSTORE_DIR, exist_ok=True)
    vectorstore.save_local(VECTORSTORE_DIR)

def search_index(query: str, k: int = 4, search_type: str = "similarity", fetch_k: int = 20):
    """
    Queries the local FAISS index using either standard similarity search or MMR.
    """
    embeddings = get_embeddings()
    index_path = os.path.join(VECTORSTORE_DIR, "index.faiss")
    
    if not os.path.exists(index_path):
        return []
        
    vectorstore = FAISS.load_local(
        VECTORSTORE_DIR,
        embeddings,
        allow_dangerous_deserialization=True
    )
    
    if search_type == "mmr":
        retriever = vectorstore.as_retriever(
            search_type="mmr",
            search_kwargs={"k": k, "fetch_k": fetch_k}
        )
    else:
        retriever = vectorstore.as_retriever(
            search_type="similarity",
            search_kwargs={"k": k}
        )
        
    return retriever.invoke(query)

def clear_vectorstore():
    """
    Deletes the FAISS index directory.
    """
    if os.path.exists(VECTORSTORE_DIR):
        shutil.rmtree(VECTORSTORE_DIR)
