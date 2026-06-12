# 🏛 政办助手 — 政府办公 AI Agent

一款 **Chrome 浏览器插件**，将国产大模型接入政府日常办公流程，覆盖 **公文处理、政策问答、会议纪要** 三大场景。

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)](https://developer.chrome.com/docs/extensions/mv3/)
[![License MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE)

## ✨ 核心功能

| 场景 | 功能 | 描述 |
|------|------|------|
| 📝 **公文** | 起草 | 输入主题 → AI 生成通知/函件/公告/请示 |
| | 润色 | 优化公文语言，符合《党政机关公文处理条例》 |
| | 摘要 | 长公文一键生成 300 字摘要 |
| 📚 **政策** | 知识库 | 上传 PDF/Word/TXT → 自动向量化建库 |
| | 语义问答 | 自然语言提问 → 精准检索 + 来源引用 |
| 📋 **会议** | 纪要 | 粘贴转写文本 → AI 生成结构化纪要 |
| | 待办 | 自动提取 TODO 列表，一键复制 |

## 🚀 安装使用

### 1. 加载插件

```
1. 克隆仓库: git clone https://github.com/Aaronchenlee/gov-agent.git
2. 打开 Chrome → chrome://extensions/
3. 开启 "开发者模式" (Developer mode)
4. 点击 "加载已解压的扩展程序" (Load unpacked)
5. 选择 gov-agent 目录
```

### 2. 配置 API

```
1. 点击插件图标 → 右上角 ⚙ 设置
2. 选择模型供应商（DeepSeek / 通义千问）
3. 填入 API Key
4. 点击「测试连接」确认可用
5. 保存设置
```

### 3. 开始使用

- 点击 Chrome 工具栏的「政办助手」图标
- Tab 切换：公文 / 政策 / 会议
- 公文起草：选择模板 → 输入主题 → 一键生成
- 政策问答：先上传文件建知识库 → 再提问

## 🏗 技术架构

```
Chrome Extension (Manifest V3)
├── popup/          # 侧边栏 UI (公文/政策/会议 三Tab)
├── options/        # 设置页 (API Key / 模型配置)
├── services/       # 业务层
│   ├── api.js      # DeepSeek/通义 API 调用
│   ├── stream.js   # SSE 流式响应
│   ├── knowledge.js# RAG 检索增强生成
│   └── storage.js  # IndexedDB + Chrome Storage
├── components/     # Web Components
│   └── markdown-render.js
└── utils/          # 工具层
    ├── prompts.js  # AI Prompt 模板
    ├── cos-sim.js  # 余弦相似度
    └── text-chunk.js# 文本分块
```

## 📋 技术特性

- **纯前端**：文件解析、分块、向量检索均在浏览器本地完成
- **RAG 架构**：Embedding → 余弦相似度检索 → LLM 增强生成
- **流式输出**：SSE ReadableStream 逐 token 打字机效果
- **本地存储**：IndexedDB 存储知识库向量，Chrome Storage 存配置
- **零依赖构建**：marked / pdf.js / mammoth 均 CDN 引入
- **深色模式**：跟随系统自动切换

## 🛡 数据安全

- 所有文件解析和向量计算在浏览器本地执行
- API Key 仅存储在 Chrome Storage，不上传任何第三方
- 无可信后端服务器，无数据收集
- 符合党政机关信息安全要求

## 📄 文档

- [产品需求文档 (PRD)](docs/PRD.md)
- [系统架构设计](docs/ARCHITECTURE.md)

## 📝 License

MIT
