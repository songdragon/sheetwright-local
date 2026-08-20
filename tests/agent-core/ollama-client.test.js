import assert from "node:assert/strict";
import test from "node:test";

import { OllamaClient, OllamaClientError } from "../../src/agent-core/ollama-client.js";

test("listModels 从本地 Ollama 标签接口读取模型", async () => {
  const requests = [];
  const client = new OllamaClient({
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return jsonResponse({
        models: [{ name: "qwen3.5:4b", size: 3400000000, modified_at: "2026-08-20T00:00:00Z" }],
      });
    },
  });

  const models = await client.listModels();

  assert.deepEqual(models, [{
    name: "qwen3.5:4b",
    size: 3400000000,
    modifiedAt: "2026-08-20T00:00:00Z",
  }]);
  assert.equal(requests[0].url, "http://127.0.0.1:11434/api/tags");
  assert.equal(requests[0].init.method, "GET");
});

test("generateStructuredJson 传递 JSON Schema、禁用流式输出并解析计划", async () => {
  const requests = [];
  const client = new OllamaClient({
    baseUrl: "http://127.0.0.1:11434/",
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return jsonResponse({ message: { content: '{"skill":"build_pivot_analysis"}' } });
    },
  });
  const schema = { type: "object" };
  const messages = [{ role: "user", content: "create a pivot" }];

  const plan = await client.generateStructuredJson({
    model: "qwen3.5:4b",
    messages,
    schema,
  });

  assert.deepEqual(plan, { skill: "build_pivot_analysis" });
  assert.equal(requests[0].url, "http://127.0.0.1:11434/api/chat");
  const body = JSON.parse(requests[0].init.body);
  assert.equal(body.model, "qwen3.5:4b");
  assert.equal(body.stream, false);
  assert.deepEqual(body.format, schema);
  assert.equal(body.options.temperature, 0);
});

test("Ollama HTTP 错误会被转换为可分类错误", async () => {
  const client = new OllamaClient({
    fetchImpl: async () => jsonResponse({ error: "model not found" }, { ok: false, status: 404 }),
  });

  await assert.rejects(
    () => client.listModels(),
    (error) => error instanceof OllamaClientError
      && error.code === "OLLAMA_HTTP_ERROR"
      && error.message === "model not found",
  );
});

test("Ollama 返回非 JSON 结构化内容时失败，而不是执行任何操作", async () => {
  const client = new OllamaClient({
    fetchImpl: async () => jsonResponse({ message: { content: "not json" } }),
  });

  await assert.rejects(
    () => client.generateStructuredJson({
      model: "qwen3.5:4b",
      messages: [{ role: "user", content: "plan" }],
      schema: { type: "object" },
    }),
    (error) => error instanceof OllamaClientError && error.code === "INVALID_STRUCTURED_JSON",
  );
});

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    async json() {
      return body;
    },
  };
}
