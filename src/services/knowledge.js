// 知识库服务 — 文件解析 / 分块 / 向量化 / 检索
import { chunkText } from "../utils/text-chunk.js";
import { topKSimilarity } from "../utils/cos-sim.js";
import { knowledgeDB } from "./storage.js";
import { getEmbedding, callAPI, callAPIStream } from "./api.js";
import { PROMPTS } from "../utils/prompts.js";

//=== 文件解析 ===
export async function parseFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "txt" || ext === "md") {
    return await file.text();
  }
  if (ext === "pdf") {
    return parsePDF(file);
  }
  if (ext === "docx") {
    return parseDOCX(file);
  }
  throw new Error(`不支持的文件格式: .${ext}，请上传 PDF / Word / TXT 文件`);
}

async function parsePDF(file) {
  const pdfjsLib = window.pdfjsLib;
  if (!pdfjsLib) throw new Error("PDF.js 未加载，请刷新页面重试");

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str).join(" ");
    fullText += text + "\n";
  }
  return fullText;
}

async function parseDOCX(file) {
  const mammoth = window.mammoth;
  if (!mammoth) throw new Error("Word 解析库未加载，请刷新页面重试");

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

//=== 知识库构建 ===
export async function buildKnowledge(file) {
  const text = await parseFile(file);
  const chunks = chunkText(text, 512, 50);

  // 逐块向量化
  const indexedChunks = [];
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await getEmbedding(chunks[i].text);
    indexedChunks.push({
      id: `${file.name}_${i}_${Date.now()}`,
      fileName: file.name,
      chunkIndex: i,
      text: chunks[i].text,
      embedding,
      position: `段落 ${i + 1}/${chunks.length}`,
    });
  }

  await knowledgeDB.addChunks(indexedChunks);
  return { fileName: file.name, chunkCount: chunks.length };
}

//=== 知识库检索 + AI 问答 ===
export async function queryKnowledge(question, onChunk) {
  // Step 1: 问题向量化
  const qEmbedding = await getEmbedding(question);

  // Step 2: 检索 top-3
  const allChunks = await knowledgeDB.getAllChunks();
  if (allChunks.length === 0) {
    throw new Error("知识库为空，请先上传政策文件");
  }
  const topChunks = topKSimilarity(qEmbedding, allChunks, 3);

  // Step 3: 构造上下文
  const contexts = topChunks.map(c => ({
    source: `${c.fileName} — ${c.position}`,
    text: c.text,
  }));

  // Step 4: 调用流式 API
  const messages = [
    { role: "system", content: PROMPTS.policySystem },
    { role: "user", content: PROMPTS.policyUser(question, contexts) },
  ];

  return callAPIStream(messages, onChunk);
}

//=== 公文起草 ===
export async function draftDocument({ template, topic, details }, onChunk) {
  const userMsg = PROMPTS.draft({ template, topic, details });
  const messages = [{ role: "user", content: userMsg }];
  return callAPIStream(messages, onChunk);
}

//=== 公文润色 ===
export async function polishDocument(text, onChunk) {
  const messages = [{ role: "user", content: PROMPTS.polish(text) }];
  return callAPIStream(messages, onChunk);
}

//=== 公文摘要 ===
export async function summarizeDocument(text, onChunk) {
  const messages = [{ role: "user", content: PROMPTS.summarize(text) }];
  return callAPIStream(messages, onChunk);
}

//=== 会议纪要 ===
export async function generateMinutes(transcript, onChunk) {
  const messages = [{ role: "user", content: PROMPTS.meetingMinutes(transcript) }];
  return callAPIStream(messages, onChunk);
}
