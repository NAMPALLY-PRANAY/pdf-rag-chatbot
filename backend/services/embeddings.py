from langchain_huggingface import HuggingFaceEmbeddings

def get_embeddings():
    """
    Initializes and returns the Sentence Transformers embedding model.
    """
    return HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )
