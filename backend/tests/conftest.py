import os
import shutil
import pytest
from fastapi.testclient import TestClient

# Set up clean directories for testing
TEST_DIR = os.path.dirname(os.path.abspath(__file__))
TEST_UPLOAD_DIR = os.path.join(TEST_DIR, "test_uploads")
TEST_VECTORSTORE_DIR = os.path.join(TEST_DIR, "test_vectorstore")

@pytest.fixture(autouse=True)
def setup_test_env(monkeypatch):
    """
    Auto-applied fixture to redirect uploads and vectorstore paths to test subdirectories.
    Cleans up the folders after each test case execution.
    """
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434-nonexistent")
    
    # Path patch backend main dirs
    import app
    monkeypatch.setattr(app, "UPLOAD_DIR", TEST_UPLOAD_DIR)
    
    # Path patch retriever service dirs
    import services.retriever
    monkeypatch.setattr(services.retriever, "VECTORSTORE_DIR", TEST_VECTORSTORE_DIR)
    
    os.makedirs(TEST_UPLOAD_DIR, exist_ok=True)
    os.makedirs(TEST_VECTORSTORE_DIR, exist_ok=True)
    
    yield
    
    # Teardown
    if os.path.exists(TEST_UPLOAD_DIR):
        shutil.rmtree(TEST_UPLOAD_DIR)
    if os.path.exists(TEST_VECTORSTORE_DIR):
        shutil.rmtree(TEST_VECTORSTORE_DIR)

@pytest.fixture
def client():
    from app import app as fastapi_app
    return TestClient(fastapi_app)
