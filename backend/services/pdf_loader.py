from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
import os

def load_and_split_pdf(file_path: str):
    """
    Loads a PDF document and splits it into semantic chunks.
    Injects the filename into the metadata for easier frontend referencing.
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"PDF file not found at: {file_path}")
        
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    
    # Customize metadata to ensure we have clear source filename
    filename = os.path.basename(file_path)
    for doc in documents:
        doc.metadata["filename"] = filename
        
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200
    )
    chunks = splitter.split_documents(documents)
    return chunks
