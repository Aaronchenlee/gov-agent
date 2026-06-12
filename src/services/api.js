// API 调用封装 — 支持 DeepSeek / 通义千问（OpenAI 兼容接口）
import { storage } from "./storage.js";
import { streamChat } from "./stream.js";

export async function getSettings() {
  return storage.getSettings();
}

// 通用 OpenAI 兼容 API 调用（非流式）
export async function callAPI(messages, { temperature = 0.7, maxTokens = 4096 } = {}) {
  const s = await getSettings();
  if (!s.apiKey) throw new Error("请先在设置页面配置 API Key");

  const resp = await fetch(`${s.apiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${s.apiKey}`,
    },
    body: JSON.stringify({
      model: s.chatModel,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: false,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`API 调用失败 (${resp.status}): ${err}`);
  }
  const data = await resp.json();
  return data.choices[0].message.content;
}

// 流式聊天（用于打字机效果输出）
export async function callAPIStream(messages, onChunk, { temperature = 0.7, maxTokens = 4096 } = {}) {
  const s = await getSettings();
  if (!s.apiKey) throw new Error("请先在设置页面配置 API Key");

  return streamChat(
    `${s.apiBaseUrl}/chat/completions`,
    s.apiKey,
    {
      model: s.chatModel,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    },
    onChunk
  );
}

// Embedding 向量化
export async function getEmbedding(text) {
  const s = await getSettings();
  if (!s.apiKey) throw new Error("请先在设置页面配置 API Key");

  // DeepSeek Chat API 也支持 embedding 端点
  const resp = await fetch(`${s.apiBaseUrl}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${s.apiKey}`,
    },
    body: JSON.stringify({
      model: s.embeddingModel,
      input: text,
    }),
  });

  if (!resp.ok) {
    throw new Error(`Embedding 调用失败 (${resp.status})`);
  }
  const data = await resp.json();
  return data.data[0].embedding;
}

// 测试 API 连接
export async function testConnection() {
  const s = await getSettings();
  if (!s.apiKey) throw new Error("API Key 未配置");

  const resp = await fetch(`${s.apiBaseUrl}/models`, {
    headers: { Authorization: `Bearer ${s.apiKey}` },
  });
  return resp.ok;
}
