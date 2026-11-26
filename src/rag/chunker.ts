import fs from 'fs';
import path from 'path';
export interface Chunk { id: string; content: string; source: string; chunkIndex: number; }
export function splitIntoChunks(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end).trim());
    start += chunkSize - overlap;
  }
  return chunks;
}
export function loadAndChunkKB(kbDir: string): Chunk[] {
  const files = fs.readdirSync(kbDir).filter(f => f.endsWith('.md'));
  const allChunks: Chunk[] = [];
  for (const file of files) {
    const content = fs.readFileSync(path.join(kbDir, file), 'utf-8');
    const chunks = splitIntoChunks(content);
    chunks.forEach((chunk, index) => {
      allChunks.push({ id: `${file}-chunk-${index}`, content, source: file, chunkIndex: index });
    });
  }
  return allChunks;
}
