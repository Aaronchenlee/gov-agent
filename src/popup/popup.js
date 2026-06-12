// popup.js — 侧边栏主入口 + Tab 路由
import "../components/markdown-render.js";
import { initTabOffice } from "../components/tab-office.js";
import { initTabPolicy } from "../components/tab-policy.js";
import { initTabMeeting } from "../components/tab-meeting.js";
import { historyDB } from "../services/storage.js";
import { testConnection } from "../services/api.js";

// 配置 PDF.js worker
if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11/build/pdf.worker.min.js";
}

const tabContent = document.getElementById("tabContent");
const tabs = { office: initTabOffice, policy: initTabPolicy, meeting: initTabMeeting };
let currentTab = "office";

// Tab 切换
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", async () => {
    const tab = btn.dataset.tab;
    if (tab === currentTab) return;

    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = tab;
    tabContent.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-secondary)">⏳ 加载中...</div>';

    await tabs[tab](tabContent);
    tabContent.scrollTop = 0;
  });
});

// 默认加载公文 Tab
await initTabOffice(tabContent);

// 设置按钮
document.getElementById("settingsBtn").addEventListener("click", () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    window.open(chrome.runtime.getURL("src/options/options.html"));
  }
});

// 历史按钮
document.getElementById("historyBtn").addEventListener("click", async () => {
  const history = await historyDB.getRecent(20);
  if (history.length === 0) {
    showToast("暂无对话历史");
    return;
  }

  tabContent.innerHTML = `
    <div class="history-panel">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span style="font-weight:600">💬 对话历史</span>
        <div>
          <button id="clearHistoryBtn" class="btn-small">🗑 清空</button>
          <button id="backHistoryBtn" class="btn-small">← 返回</button>
        </div>
      </div>
      <div style="max-height:380px;overflow-y:auto;font-size:12px;line-height:1.6">
        ${history.map(h => {
          const role = h.role === "user" ? "🧑‍💼" : "🤖";
          const preview = (h.content || "").slice(0, 150).replace(/\n/g, " ");
          return `<div style="margin-bottom:8px;padding:6px 8px;background:var(--bg-secondary);border-radius:4px">
            ${role} <span style="color:var(--text-secondary)">${new Date(h.timestamp).toLocaleString("zh-CN")}</span><br>${preview}
          </div>`;
        }).join("")}
      </div>
    </div>
  `;

  document.getElementById("backHistoryBtn").addEventListener("click", () => {
    tabs[currentTab](tabContent);
  });

  document.getElementById("clearHistoryBtn").addEventListener("click", async () => {
    await historyDB.clear();
    showToast("历史已清空");
    tabs[currentTab](tabContent);
  });
});

// Toast 提示
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2000);
}

// 初次加载时检查 API Key
(async () => {
  const { apiKey } = await chrome.storage.sync.get("apiKey");
  if (!apiKey) {
    setTimeout(() => showToast("⚠ 请先在设置页面配置 API Key"), 500);
  }
})();
