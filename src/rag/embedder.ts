import fetch from 'node-fetch';
const OLLAMA_URL = 'http://localhost:11434/api/embeddings';
const MODEL = 'nomic-embed-text';
export async function getEmbedding(text: string): Promise<number[]> {
  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, prompt: text }),
  });
  if (!response.ok) throw new Error(`Error de Ollama: ${response.statusText}`);
  const data = await response.json() as { embedding: number[] };
  return data.embedding;
}
export async function getEmbeddings(texts: string[]): Promise<number[][]> {
  const embeddings: number[][] = [];
  for (const text of texts) { embeddings.push(await getEmbedding(text)); }
  return embeddings;
}
