/**
 * Thin local-only Ollama adapter. Networking is injected so all unit tests run
 * without a model process or external network access.
 */
export class OllamaClient {
  constructor({ baseUrl = "http://127.0.0.1:11434", fetchImpl = globalThis.fetch } = {}) {
    if (typeof fetchImpl !== "function") {
      throw new TypeError("fetchImpl 必须是函数。" );
    }

    this.baseUrl = baseUrl.replace(/\/$/u, "");
    this.fetchImpl = fetchImpl;
  }

  async listModels() {
    const response = await this.#request("/api/tags", { method: "GET" });
    if (!Array.isArray(response.models)) {
      throw new OllamaClientError("INVALID_TAGS_RESPONSE", "Ollama 返回的模型列表无效。" );
    }

    return response.models.map((model) => ({
      name: model.name,
      size: model.size,
      modifiedAt: model.modified_at,
    }));
  }

  async generateStructuredJson({ model, messages, schema, options = {} }) {
    if (typeof model !== "string" || model.trim().length === 0) {
      throw new TypeError("model 不能为空。" );
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new TypeError("messages 必须包含至少一条消息。" );
    }
    if (!schema || typeof schema !== "object") {
      throw new TypeError("schema 必须是对象。" );
    }

    const payload = {
      model,
      messages,
      stream: false,
      format: schema,
      options: {
        temperature: 0,
        ...options,
      },
    };
    const response = await this.#request("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    const content = response?.message?.content;
    if (typeof content !== "string") {
      throw new OllamaClientError("INVALID_CHAT_RESPONSE", "Ollama 未返回结构化消息内容。" );
    }

    try {
      return JSON.parse(content);
    } catch {
      throw new OllamaClientError("INVALID_STRUCTURED_JSON", "Ollama 返回内容不是合法 JSON。", { content });
    }
  }

  async #request(path, init) {
    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, init);
    } catch (cause) {
      throw new OllamaClientError("OLLAMA_UNREACHABLE", "无法连接本地 Ollama 服务。", { cause });
    }

    let body;
    try {
      body = await response.json();
    } catch (cause) {
      throw new OllamaClientError("INVALID_OLLAMA_RESPONSE", "Ollama 返回了无法解析的响应。", { cause });
    }

    if (!response.ok) {
      throw new OllamaClientError(
        "OLLAMA_HTTP_ERROR",
        typeof body?.error === "string" ? body.error : `Ollama 请求失败（${response.status}）。`,
        { status: response.status, body },
      );
    }

    return body;
  }
}

export class OllamaClientError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "OllamaClientError";
    this.code = code;
    this.details = details;
  }
}
