import axios from "axios";

const API_BASE_URL = "http://localhost:8001";

export const api = {
  /**
   * Retrieves backend health status and Ollama availability.
   */
  async fetchHealth() {
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data;
  },

  /**
   * Retrieves the list of uploaded PDFs from the backend.
   */
  async fetchFiles() {
    const response = await axios.get(`${API_BASE_URL}/files`);
    return response.data;
  },

  /**
   * Clears the backend vector database and deletes local upload copies.
   */
  async clearDatabase() {
    const response = await axios.delete(`${API_BASE_URL}/clear`);
    return response.data;
  },

  /**
   * Uploads one or more PDF files using Axios for progress tracking.
   */
  async uploadPDFs(files, onProgress) {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  /**
   * Performs an SSE POST request to stream model response tokens and sources.
   */
  async streamChat({
    question,
    k,
    searchType,
    fetchK,
    model,
    onSources,
    onChunk,
    onError,
    onDone,
  }) {
    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
          k: parseInt(k),
          search_type: searchType,
          fetch_k: parseInt(fetchK),
          model,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server returned error ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body available for streaming");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");

        // Keep the last incomplete block in buffer
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;

          const dataStr = trimmed.slice(6);
          if (dataStr === "[DONE]") {
            onDone();
            return;
          }

          try {
            const payload = JSON.parse(dataStr);
            if (payload.error) {
              onError(new Error(payload.error));
            } else if (payload.type === "sources") {
              onSources(payload.sources);
            } else if (payload.text) {
              onChunk(payload.text);
            }
          } catch (err) {
            console.error("Error parsing SSE line:", trimmed, err);
          }
        }
      }
    } catch (error) {
      onError(error);
    }
  },
};
