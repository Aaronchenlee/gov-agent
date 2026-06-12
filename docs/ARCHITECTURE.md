# 政府办公 Agent — 系统架构设计

> 版本：v1.0 | 日期：2026-06-12 | 作者：高见远（Gao）· 架构师

---

## 一、技术选型

| 层 | 选型 | 理由 |
|----|------|------|
| 浏览器插件框架 | **Manifest V3** | Chrome 强制要求，Service Worker 架构 |
| UI 框架 | **原生 HTML/CSS/JS + Lit** | 轻量 Web Components，无构建工具负担 |
| Markdown 渲染 | **marked.js** | 轻量，CDN 引入 |
| PDF 解析 | **pdf.js (CDN)** | Mozilla 维护，纯前端解析 |
| Word 解析 | **mammoth.js (CDN)** | 纯前端 .docx 转文本 |
| 向量/Embedding | **DeepSeek API embedding** | 调用远程，512维向量 |
| 相似度计算 | **余弦相似度（手写）** | 纯 JS 数学运算，无依赖 |
| 本地存储 | **IndexedDB + Chrome Storage** | IndexedDB 存知识库；Chrome Storage 存配置 |
| 大模型 API | **DeepSeek Chat + 通义千问** | 用户可选，统一 OpenAI 兼容接口 |
| 流式输出 | **SSE / Fetch ReadableStream** | 实时打字机效果 |

---

## 二、文件结构

```
gov-agent/
├── manifest.json              # Chrome Extension V3 配置
├── src/
│   ├── popup/                 # 侧边栏 UI
│   │   ├── popup.html         # 侧边栏 HTML
│   │   ├── popup.css          # 样式（含深色模式）
│   │   └── popup.js           # 主逻辑 + Tab 路由
│   ├── options/               # 设置页面
│   │   ├── options.html
│   │   ├── options.css
│   │   └── options.js
│   ├── services/
│   │   ├── api.js             # API 调用封装（DeepSeek/通义）
│   │   ├── storage.js         # Chrome Storage + IndexedDB 封装
│   │   ├── knowledge.js       # 知识库：解析/分块/向量化/检索
│   │   └── stream.js          # SSE 流式响应处理
│   ├── components/
│   │   ├── chat-bubble.js     # 对话气泡 Web Component
│   │   ├── tab-office.js      # 公文处理 Tab 组件
│   │   ├── tab-policy.js      # 政策问答 Tab 组件
│   │   ├── tab-meeting.js     # 会议助手 Tab 组件
│   │   └── markdown-render.js # Markdown 渲染组件
│   ├── utils/
│   │   ├── cos-sim.js         # 余弦相似度
│   │   ├── text-chunk.js      # 文本分块
│   │   └── prompts.js         # AI Prompt 模板库
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
└── README.md
```

## 三、架构图

```
┌──────────────────────────────────────────────────────┐
│                 Chrome Extension                      │
│                                                      │
│  ┌──────────────┐   ┌──────────────┐                 │
│  │  popup/      │   │  options/    │                 │
│  │  侧边栏 UI    │   │  设置页面     │                 │
│  │  Tab: 公文    │   │  API Key配置  │                │
│  │  Tab: 政策    │   │  模型选择     │                 │
│  │  Tab: 会议    │   │  知识库管理   │                │
│  └──────┬───────┘   └──────┬───────┘                 │
│         │                  │                          │
│         ▼                  ▼                          │
│  ┌─────────────────────────────────────┐             │
│  │          services/                   │             │
│  │  ┌──────┐ ┌──────────┐ ┌─────────┐ │             │
│  │  │ api  │ │ stream   │ │knowledge│ │             │
│  │  │ API  │ │ SSE流式  │ │ 文件解析 │ │             │
│  │  │ 调用 │ │ 响应处理  │ │ 分块检索 │ │             │
│  │  └──┬───┘ └────┬─────┘ └────┬────┘ │             │
│  │     │          │            │       │             │
│  │  ┌──┴──────────┴────────────┴───┐   │             │
│  │  │         storage.js            │   │             │
│  │  │  IndexedDB   Chrome Storage   │   │             │
│  │  └──────────────────────────────┘   │             │
│  └─────────────────────────────────────┘             │
│         │                                             │
└─────────┼─────────────────────────────────────────────┘
          │  HTTPS
          ▼
┌─────────────────────┐
│  DeepSeek / 通义 API │
│  - Chat Completions  │
│  - Embeddings        │
│  (OpenAI 兼容接口)   │
└─────────────────────┘
```

---

## 四、核心数据流

### 4.1 公文起草（流式生成）

```
用户输入主题 → popup.js 收集参数 → api.js 构造请求 → DeepSeek API
    ↓ (SSE Stream)
stream.js 逐 token 接收 → markdown-render.js 渲染 → 弹出框滚动跟随
    ↓ (完成)
用户点击 [复制] → 剪贴板
```

### 4.2 政策问答（RAG 检索增强生成）

```
用户上传文件 → knowledge.js:
  Step 1: pdf.js/mammoth.js 解析 → 纯文本
  Step 2: text-chunk.js 分块 (512 tokens, overlap 50)
  Step 3: 存 IndexedDB (id, text, embedding, source)

用户提问 → knowledge.js:
  Step 4: api.js 调用 embedding API → 问题向量
  Step 5: cos-sim.js 逐块计算相似度 → top-3
  Step 6: 构造 Prompt = 检索块 + 用户问题
  Step 7: api.js 流式调用 Chat API → 渲染回答
           回答末尾自动追加引用标注
```

### 4.3 会议纪要

```
用户粘贴转写文本 → tab-meeting.js:
  Step 1: 调用 prompts.js 加载"会议纪要"模板
  Step 2: api.js 流式调用 Chat API
  Step 3: 解析输出 → 纪要区域 + 待办区域
  Step 4: 用户点击 [复制待办] → 剪贴板
```

---

## 五、关键数据结构

### IndexedDB — knowledge 表

```js
{
  id: "uuid",           // 主键
  fileName: "防汛条例.pdf",  // 来源文件名
  chunkIndex: 0,        // 分块索引
  text: "...",          // 文本内容
  embedding: [0.12, -0.34, ...], // 512维向量
  position: "第三章第15条"  // 文件内位置标注
}
```

### Chrome Storage — settings

```js
{
  apiProvider: "deepseek",      // deepseek | qwen
  apiKey: "sk-xxx",
  apiBaseUrl: "https://api.deepseek.com/v1",
  embeddingModel: "deepseek-chat",
  chatModel: "deepseek-chat",
  theme: "auto"                 // light | dark | auto
}
```

---

## 六、任务分解（实现顺序）

| 序号 | 任务 | 文件 | 依赖 |
|------|------|------|------|
| T1 | manifest.json + 图标 | manifest.json, icons/* | 无 |
| T2 | utils 工具层 | prompts.js, text-chunk.js, cos-sim.js | 无 |
| T3 | storage 层 | storage.js | 无 |
| T4 | API 层 | api.js, stream.js | T2 + T3 |
| T5 | knowledge 层 | knowledge.js | T2 + T3 + T4 |
| T6 | Web Components | chat-bubble.js, markdown-render.js | 无 |
| T7 | Tab 组件 ×3 | tab-office.js, tab-policy.js, tab-meeting.js | T4 + T5 + T6 |
| T8 | popup.html/css/js | popup/* | T6 + T7 |
| T9 | options 设置页 | options/* | T3 |
| T10 | README | README.md | 全部 |

---

## 七、依赖清单（CDN，无需 npm）

| 库 | 用途 | CDN 地址 |
|----|------|----------|
| marked | Markdown 渲染 | cdn.jsdelivr.net/npm/marked |
| pdf.js | PDF 文本提取 | cdn.jsdelivr.net/npm/pdfjs-dist |
| mammoth | Word 文本提取 | cdn.jsdelivr.net/npm/mammoth |

---

## 八、待明确事项

1. 是否需要多文件交叉检索（一次提问检索多个文件）？当前设计为单文件知识库
2. 是否需要 Web Worker 处理大文件解析以避免 UI 卡顿？
3. 图标资源使用 emoji 占位还是需要专业图标集？

---

*文档结束*
