// 公文处理 Tab — 起草 / 润色 / 摘要
import { draftDocument, polishDocument, summarizeDocument } from "../services/knowledge.js";
import { OFFICE_TEMPLATES } from "../utils/prompts.js";
import { historyDB } from "../services/storage.js";

export function initTabOffice(container) {
  let mode = "draft"; // draft | polish | summarize
  let isGenerating = false;

  container.innerHTML = `
    <div class="office-tab">
      <div class="mode-switcher">
        <button class="mode-btn active" data-mode="draft">✏ 起草</button>
        <button class="mode-btn" data-mode="polish">✨ 润色</button>
        <button class="mode-btn" data-mode="summarize">📄 摘要</button>
      </div>

      <div id="draftOptions" class="draft-options">
        <div class="form-row">
          <label>模板类型</label>
          <select id="templateType">
            ${OFFICE_TEMPLATES.map(t => `<option value="${t.value}">${t.icon} ${t.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <label>主题/标题</label>
          <input id="topicInput" type="text" placeholder="例如：关于做好2026年防汛工作的通知">
        </div>
        <div class="form-row">
          <label>补充要求 <span class="hint">（可选）</span></label>
          <textarea id="detailsInput" rows="2" placeholder="如：主送XX部门、抄送XX、重点强调XX方面"></textarea>
        </div>
      </div>

      <div id="polishInput" style="display:none">
        <textarea id="polishTextarea" rows="8" placeholder="粘贴需要润色的公文全文..."></textarea>
      </div>

      <div id="summaryInput" style="display:none">
        <textarea id="summaryTextarea" rows="8" placeholder="粘贴需要生成摘要的长公文..."></textarea>
      </div>

      <div class="action-row">
        <button id="generateBtn" class="btn-primary">🚀 开始生成</button>
        <button id="stopBtn" class="btn-secondary" style="display:none">⏹ 停止</button>
      </div>

      <div id="outputArea" class="output-area" style="display:none">
        <div class="output-header">
          <span class="output-label">生成结果</span>
          <div class="output-actions">
            <button id="copyBtn" class="btn-small">📋 复制</button>
            <button id="clearOutputBtn" class="btn-small">🗑 清空</button>
          </div>
        </div>
        <markdown-render id="outputContent" content=""></markdown-render>
      </div>
    </div>
  `;

  // 模式切换
  container.querySelectorAll(".mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      container.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      container.querySelector("#draftOptions").style.display = mode === "draft" ? "block" : "none";
      container.querySelector("#polishInput").style.display = mode === "polish" ? "block" : "none";
      container.querySelector("#summaryInput").style.display = mode === "summarize" ? "block" : "none";
      container.querySelector("#outputArea").style.display = "none";
      container.querySelector("#outputContent").setAttribute("content", "");
    });
  });

  // 生成按钮
  container.querySelector("#generateBtn").addEventListener("click", async () => {
    if (isGenerating) return;
    const outputContent = container.querySelector("#outputContent");
    const outputArea = container.querySelector("#outputArea");
    const generateBtn = container.querySelector("#generateBtn");
    const stopBtn = container.querySelector("#stopBtn");

    try {
      isGenerating = true;
      generateBtn.style.display = "none";
      stopBtn.style.display = "inline-block";
      outputArea.style.display = "block";
      outputContent.setAttribute("content", "⏳ 正在生成...");

      const onChunk = (delta, fullText) => {
        outputContent.setAttribute("content", fullText);
      };

      let result = "";
      if (mode === "draft") {
        const template = container.querySelector("#templateType").value;
        const topic = container.querySelector("#topicInput").value.trim();
        const details = container.querySelector("#detailsInput").value.trim();
        if (!topic) throw new Error("请输入公文主题");
        result = await draftDocument({ template, topic, details }, onChunk);
      } else if (mode === "polish") {
        const text = container.querySelector("#polishTextarea").value.trim();
        if (!text) throw new Error("请粘贴需要润色的公文");
        result = await polishDocument(text, onChunk);
      } else {
        const text = container.querySelector("#summaryTextarea").value.trim();
        if (!text) throw new Error("请粘贴需要摘要的公文");
        result = await summarizeDocument(text, onChunk);
      }

      await historyDB.add({ role: "user", content: mode === "draft" ? container.querySelector("#topicInput").value : "润色/摘要请求" });
      await historyDB.add({ role: "assistant", content: result });

    } catch (err) {
      outputContent.setAttribute("content", `❌ **错误：** ${err.message}`);
    } finally {
      isGenerating = false;
      generateBtn.style.display = "inline-block";
      stopBtn.style.display = "none";
    }
  });

  // 停止按钮
  container.querySelector("#stopBtn").addEventListener("click", () => {
    isGenerating = false;
    container.querySelector("#generateBtn").style.display = "inline-block";
    container.querySelector("#stopBtn").style.display = "none";
  });

  // 复制
  container.querySelector("#copyBtn").addEventListener("click", () => {
    const text = container.querySelector("#outputContent").getAttribute("content");
    navigator.clipboard.writeText(text).then(() => {
      const btn = container.querySelector("#copyBtn");
      btn.textContent = "✅ 已复制";
      setTimeout(() => (btn.textContent = "📋 复制"), 1500);
    });
  });

  // 清空
  container.querySelector("#clearOutputBtn").addEventListener("click", () => {
    container.querySelector("#outputContent").setAttribute("content", "");
    container.querySelector("#outputArea").style.display = "none";
  });
}
