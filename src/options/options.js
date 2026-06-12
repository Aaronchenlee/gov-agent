// options.js — 设置页面逻辑
import { storage } from "../services/storage.js";
import { testConnection } from "../services/api.js";

const statusMsg = document.getElementById("statusMsg");

// 加载设置
async function loadSettings() {
  const s = await storage.getSettings();
  document.getElementById("apiProvider").value = s.apiProvider;
  document.getElementById("apiKey").value = s.apiKey;
  document.getElementById("apiBaseUrl").value = s.apiBaseUrl;
  document.getElementById("chatModel").value = s.chatModel;
  document.getElementById("embeddingModel").value = s.embeddingModel;
  document.getElementById("theme").value = s.theme;
}

await loadSettings();

// 模型供应商切换 → 自动更新 API URL 和模型列表
document.getElementById("apiProvider").addEventListener("change", function () {
  const provider = this.value;
  if (provider === "deepseek") {
    document.getElementById("apiBaseUrl").value = "https://api.deepseek.com/v1";
    document.getElementById("chatModel").innerHTML = `
      <option value="deepseek-chat">deepseek-chat</option>
      <option value="deepseek-reasoner">deepseek-reasoner</option>
    `;
    document.getElementById("embeddingModel").value = "deepseek-chat";
  } else {
    document.getElementById("apiBaseUrl").value = "https://dashscope.aliyuncs.com/compatible-mode/v1";
    document.getElementById("chatModel").innerHTML = `
      <option value="qwen-plus">qwen-plus</option>
      <option value="qwen-max">qwen-max</option>
    `;
    document.getElementById("embeddingModel").value = "text-embedding-v3";
  }
});

// 测试连接
document.getElementById("testBtn").addEventListener("click", async () => {
  const testSpan = document.getElementById("testStatus");
  testSpan.textContent = "⏳ 测试中...";
  testSpan.style.color = "";

  // 先保存当前设置
  await saveSettingsQuiet();

  try {
    const ok = await testConnection();
    testSpan.textContent = ok ? "✅ 连接成功" : "❌ 连接失败";
    testSpan.style.color = ok ? "#16a34a" : "#dc2626";
  } catch (err) {
    testSpan.textContent = `❌ ${err.message}`;
    testSpan.style.color = "#dc2626";
  }
});

// 保存（不显示提示）
async function saveSettingsQuiet() {
  await storage.saveSettings({
    apiProvider: document.getElementById("apiProvider").value,
    apiKey: document.getElementById("apiKey").value.trim(),
    apiBaseUrl: document.getElementById("apiBaseUrl").value.trim(),
    chatModel: document.getElementById("chatModel").value,
    embeddingModel: document.getElementById("embeddingModel").value.trim(),
    theme: document.getElementById("theme").value,
  });
}

// 保存设置
document.getElementById("saveBtn").addEventListener("click", async () => {
  await saveSettingsQuiet();
  statusMsg.textContent = "✅ 设置已保存";
  statusMsg.className = "status-msg success";
  setTimeout(() => {
    statusMsg.textContent = "";
    statusMsg.className = "status-msg";
  }, 2000);
});
