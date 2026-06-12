// 文本分块工具
export function chunkText(text, chunkSize = 512, overlap = 50) {
  const sentences = text.split(/(?<=[。！？.!?\n])/);
  const chunks = [];
  let current = "";
  let startIdx = 0;

  for (let i = 0; i < sentences.length; i++) {
    if ((current + sentences[i]).length > chunkSize && current.length > 0) {
      chunks.push({
        text: current.trim(),
        start: startIdx,
        end: startIdx + current.length,
      });
      // overlap: 保留最后 overlap 个字符
      const overlapText = current.slice(-overlap);
      current = overlapText + sentences[i];
      startIdx = startIdx + current.length - sentences[i].length;
    } else {
      current += sentences[i];
    }
  }
  if (current.trim()) {
    chunks.push({ text: current.trim(), start: startIdx, end: startIdx + current.length });
  }
  return chunks;
}
