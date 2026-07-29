import os
import pytest
from services.pdf_loader import load_and_split_pdf

def test_load_and_split_pdf_not_found():
    with pytest.raises(FileNotFoundError):
        load_and_split_pdf("nonexistent.pdf")

def test_load_and_split_pdf_success():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dummy_pdf_path = os.path.join(base_dir, "dummy.pdf")
    
    assert os.path.exists(dummy_pdf_path), f"dummy.pdf not found at: {dummy_pdf_path}"
    
    chunks = load_and_split_pdf(dummy_pdf_path)
    assert len(chunks) > 0
    for chunk in chunks:
        assert chunk.metadata["filename"] == "dummy.pdf"
        assert "page" in chunk.metadata
