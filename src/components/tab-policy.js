// 政策问答 Tab — 知识库上传 + 检索问答
import { buildKnowledge, queryKnowledge } from "../services/knowledge.js";
import { knowledgeDB } from "../services/storage.js";
import { historyDB } from "../services/storage.js";

export async function initTabPolicy(container) {
  const fileList = await knowledgeDB.getFileNames();

  container.innerHTML = `
    <div class="policy-tab">
      <div class="kb-section">
        <div class="kb-header">
          <span>📚 知识库 <span class="hint">（已上传 ${fileList.length} 个文件）</span></span>
          <button id="refreshFilesBtn" class="btn-small">🔄 刷新</button>
        </div>
        <div id="fileList" class="file-list">
          ${fileList.length === 0 ? '<div class="empty-hint">尚未上传文件，请上传政策 PDF/Word/TXT</div>' :
            fileList.map(f => `<div class="file-item"><span>📎 ${f}</span><button class="btn-small danger" data-file="${f}">删除</button></div>`).join("")}
        </div>
        <div class="upload-row">
          <input type="file" id="fileInput" accept=".pdf,.docx,.txt" style="display:none">
          <button id="uploadBtn" class="btn-primary">📤 上传文件</button>
          <button id="clearKBBtn" class="btn-secondary">🗑 清空知识库</button>
        </div>
        <div id="uploadStatus" class="upload-status"></div>
      </div>

      <div class="qa-section">
        <div class="chat-box" id="policyChat"></div>
        <div class="chat-input-row">
          <textarea id="questionInput" rows="2" placeholder="输入您想查询的政策问题，如：防汛物资储备有什么具体要求？"></textarea>
          <button id="askBtn" class="btn-primary">🔍 提问</button>
        </div>
      </div>
    </div>
  `;

  // 上传文件
  container.querySelector("#uploadBtn").addEventListener("click", () => {
    container.querySelector("#fileInput").click();
  });

  container.querySelector("#fileInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const status = container.querySelector("#uploadStatus");
    status.textContent = `⏳ 正在处理 ${file.name}...`;
    try {
      const { fileName, chunkCount } = await buildKnowledge(file);
      status.textContent = `✅ ${fileName} 上传成功（${chunkCount} 个文本块已向量化）`;
      setTimeout(() => {
        initTabPolicy(container); // 刷新文件列表
      }, 1000);
    } catch (err) {
      status.textContent = `❌ ${err.message}`;
    }
  });

  // 清空知识库
  container.querySelector("#clearKBBtn").addEventListener("click", async () => {
    if (!confirm("确定清空知识库？所有已上传文件将被删除。")) return;
    await knowledgeDB.clearAll();
    initTabPolicy(container);
  });

  // 删除单个文件
  container.querySelectorAll("[data-file]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await knowledgeDB.deleteFile(btn.dataset.file);
      initTabPolicy(container);
    });
  });

  // 刷新
  container.querySelector("#refreshFilesBtn").addEventListener("click", () => {
    initTabPolicy(container);
  });

  // 提问
  container.querySelector("#askBtn").addEventListener("click", async () => {
    const input = container.querySelector("#questionInput");
    const question = input.value.trim();
    if (!question) return;

    const chatBox = container.querySelector("#policyChat");
    const askBtn = container.querySelector("#askBtn");

    // 添加用户问题
    chatBox.innerHTML += `<div class="chat-msg user"><span>🧑‍💼</span><div>${question}</div></div>`;

    // 添加 AI 回答占位
    const answerDiv = document.createElement("div");
    answerDiv.className = "chat-msg ai";
    answerDiv.innerHTML = `<span>🤖</span><div class="ai-content">⏳ 检索中...</div>`;
    chatBox.appendChild(answerDiv);
    const contentDiv = answerDiv.querySelector(".ai-content");

    input.value = "";
    askBtn.disabled = true;
    input.disabled = true;

    try {
      await queryKnowledge(question, (delta, fullText) => {
        contentDiv.innerHTML = window.marked?.parse(fullText) || fullText;
        chatBox.scrollTop = chatBox.scrollHeight;
      });
      await historyDB.add({ role: "user", content: question });
      await historyDB.add({ role: "assistant", content: contentDiv.textContent });
    } catch (err) {
      contentDiv.textContent = `❌ ${err.message}`;
    } finally {
      askBtn.disabled = false;
      input.disabled = false;
      input.focus();
      chatBox.scrollTop = chatBox.scrollHeight;
    }
  });

  // 回车发送
  container.querySelector("#questionInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      container.querySelector("#askBtn").click();
    }
  });
}
