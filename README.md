# full-stack PDF RAG Chatbot (React + FastAPI + LangChain + FAISS + Ollama)

A production-grade Retrieval-Augmented Generation (RAG) chatbot designed for conversational querying of single or multiple PDF documents. Features an interactive, glassmorphic React frontend and a FastAPI backend using LangChain for document chunking, HuggingFace sentence embeddings, FAISS for vector indexing, and local Qwen LLMs via Ollama.

---

## 🏗️ Project Architecture

```mermaid
flowchart TD
    User([User]) <-->|Interact| UI[React Chat Interface]
    UI -->|1. Upload PDF| UploadAPI[FastAPI Upload API]
    UI -->|4. Ask Question| ChatAPI[FastAPI Chat API]
    
    subgraph Backend [FastAPI Backend]
        UploadAPI -->|Save & Load| PDFLoader[PyPDFLoader]
        PDFLoader -->|2. Text Chunking| Splitter[RecursiveCharacterSplitter]
        Splitter -->|3. Generate Embeddings| EmbedModel[HuggingFace Embeddings]
        EmbedModel -->|Write Index| VectorDB[(FAISS Vector Store)]
        
        ChatAPI -->|Retrieve Context| VectorDB
        VectorDB -->|Similarity / MMR Search| Context[Relevant Passages & Sources]
        Context -->|Build Prompt| Prompt[Prompt Template]
        Prompt -->|Local Inference| Ollama[ChatOllama Qwen 2.5]
        Ollama -->|5. SSE Token Stream| ChatAPI
    end
```

---

## 🛠️ Tech Stack

*   **Frontend**: React, Vite, Lucide Icons, Axios.
*   **Styling**: High-fidelity custom Vanilla CSS (dark theme, glassmorphism).
*   **Backend**: FastAPI, Uvicorn, Python 3.13, Pydantic.
*   **RAG & Orchestration**: LangChain, LangChain Community.
*   **Embeddings**: HuggingFace Sentence Transformers (`all-MiniLM-L6-v2`).
*   **Vector Database**: FAISS (local index files).
*   **Local LLM Service**: Ollama running Qwen (`qwen2.5-coder:1.5b` or `qwen2.5:7b`).

---

## 🚀 Setup & Execution

1.  [Install Ollama](https://ollama.com/) (Optional - only needed for real AI generation)
2.  Pull a local model:
    ```bash
    ollama pull qwen2.5-coder:1.5b
    ```

### 💡 Instant Testing with Demo Mode

If you do not have Ollama installed, running, or configured locally, you can still test the entire ingestion and retrieval pipeline!
Simply select the **Demo / Mock Mode** in the Local LLM dropdown in the settings sidebar. You can upload any PDF, index it, and perform search queries. The chatbot will dynamically retrieve the semantic context matching your query and stream the verified findings word-by-word.


### 🐋 Run with Docker Compose (Recommended)

To launch the full stack (React Frontend + FastAPI Backend) in containers with a single command:

```bash
docker-compose up --build
```

- **React Frontend** runs at: [http://localhost:5174/](http://localhost:5174/)
- **FastAPI Backend** runs at: [http://localhost:8001/](http://localhost:8001/)
- Uploaded files and FAISS indices are automatically persisted on your host machine under `backend/uploads/` and `backend/vectorstore/`.

---

### 💻 Run Manually (Local Development Option)

If you prefer to run the applications directly in your local terminal:

#### 1. Launch FastAPI Backend

Navigate to the `backend/` directory, set up a virtual environment, and install dependencies:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install langchain-ollama
uvicorn app:app --port 8001
```

The backend server runs at `http://localhost:8001`.

#### 2. Launch React Frontend

Navigate to the `frontend/` directory, install Node modules, and run the development build:

```bash
cd frontend
npm install
npm run dev
```

Open the app in your browser at the URL shown in the terminal (usually `http://localhost:5174` if port 5173 is occupied).

---

## 🌟 Key Features

*   **Multi-PDF Processing**: Drag and drop multiple PDF files to index them incrementally.
*   **Configurable Retrieval**: Adjust the number of retrieved chunks ($K$) and toggle between standard similarity search and Maximal Marginal Relevance (MMR) search to reduce redundancy.
*   **Streaming Responses**: Answers are streamed token-by-token in real time using Server-Sent Events (SSE).
*   **Interactive Source Panel**: Click on citation badges underneath answers to read the exact text passages retrieved from source pages.
*   **Local & Secure**: All text embedding and LLM inference run strictly on your local machine.