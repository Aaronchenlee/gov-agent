// 会议助手 Tab — 转写文本 → 纪要 + 待办
import { generateMinutes } from "../services/knowledge.js";
import { historyDB } from "../services/storage.js";

export function initTabMeeting(container) {
  let isGenerating = false;

  container.innerHTML = `
    <div class="meeting-tab">
      <div class="input-section">
        <label>📝 会议转写文本</label>
        <textarea id="transcriptInput" rows="8" placeholder="粘贴会议录音转写文本，或将录音文字复制到此处...&#10;&#10;示例：&#10;张局长：今天我们讨论一下防汛工作...&#10;李处长：我汇报一下目前的物资储备情况...&#10;王科长：关于应急预案，我提几点建议..."></textarea>
      </div>

      <div class="action-row">
        <button id="generateMinutesBtn" class="btn-primary">📋 生成会议纪要</button>
        <button id="stopMinutesBtn" class="btn-secondary" style="display:none">⏹ 停止</button>
      </div>

      <div id="minutesOutput" style="display:none">
        <div class="output-header">
          <span class="output-label">📋 会议纪要</span>
          <div class="output-actions">
            <button id="copyMinsBtn" class="btn-small">📋 复制纪要</button>
            <button id="copyTodosBtn" class="btn-small">📌 复制待办</button>
            <button id="clearMinsBtn" class="btn-small">🗑 清空</button>
          </div>
        </div>
        <markdown-render id="minutesContent" content=""></markdown-render>
      </div>
    </div>
  `;

  container.querySelector("#generateMinutesBtn").addEventListener("click", async () => {
    if (isGenerating) return;
    const transcript = container.querySelector("#transcriptInput").value.trim();
    if (!transcript) return alert("请粘贴会议转写文本");

    const outputArea = container.querySelector("#minutesOutput");
    const outputContent = container.querySelector("#minutesContent");
    const genBtn = container.querySelector("#generateMinutesBtn");
    const stopBtn = container.querySelector("#stopMinutesBtn");

    try {
      isGenerating = true;
      genBtn.style.display = "none";
      stopBtn.style.display = "inline-block";
      outputArea.style.display = "block";
      outputContent.setAttribute("content", "⏳ 正在生成会议纪要...");

      const onChunk = (delta, fullText) => {
        outputContent.setAttribute("content", fullText);
      };

      const result = await generateMinutes(transcript, onChunk);
      await historyDB.add({ role: "user", content: "会议转写文本 (已省略详细内容)" });
      await historyDB.add({ role: "assistant", content: result });

    } catch (err) {
      outputContent.setAttribute("content", `❌ **错误：** ${err.message}`);
    } finally {
      isGenerating = false;
      genBtn.style.display = "inline-block";
      stopBtn.style.display = "none";
    }
  });

  container.querySelector("#stopMinutesBtn").addEventListener("click", () => {
    isGenerating = false;
    container.querySelector("#generateMinutesBtn").style.display = "inline-block";
    container.querySelector("#stopMinutesBtn").style.display = "none";
  });

  // 复制纪要
  container.querySelector("#copyMinsBtn").addEventListener("click", () => {
    const text = container.querySelector("#minutesContent").getAttribute("content");
    navigator.clipboard.writeText(text).then(() => {
      const btn = container.querySelector("#copyMinsBtn");
      btn.textContent = "✅ 已复制";
      setTimeout(() => (btn.textContent = "📋 复制纪要"), 1500);
    });
  });

  // 复制待办（只提取 - [ ] 开头的行）
  container.querySelector("#copyTodosBtn").addEventListener("click", () => {
    const fullText = container.querySelector("#minutesContent").getAttribute("content");
    const todoLines = fullText.split("\n").filter(l => l.trim().startsWith("- [ ]"));
    const todos = todoLines.length > 0 ? todoLines.join("\n") : "（未识别到待办事项）";
    navigator.clipboard.writeText(todos).then(() => {
      const btn = container.querySelector("#copyTodosBtn");
      btn.textContent = "✅ 已复制";
      setTimeout(() => (btn.textContent = "📌 复制待办"), 1500);
    });
  });

  container.querySelector("#clearMinsBtn").addEventListener("click", () => {
    container.querySelector("#minutesContent").setAttribute("content", "");
    container.querySelector("#minutesOutput").style.display = "none";
  });
}
