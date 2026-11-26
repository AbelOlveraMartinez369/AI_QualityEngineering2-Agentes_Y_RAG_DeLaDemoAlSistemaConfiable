import fetch from 'node-fetch';
import { Chunk } from './chunker';
import '../utils/env';
const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-flash';
export interface RAGResponse { answer: string; sources: Chunk[]; }
export async function generateAnswer(query: string, chunks: Chunk[]): Promise<RAGResponse> {
  const context = chunks.map((chunk, i) => `[${i + 1}] ${chunk.source}:\n${chunk.content}`).join('\n\n');
  const prompt = `Eres un asistente de QA para PetClinic. Responde la pregunta del usuario usando SOLO la información proporcionada en el contexto. Si la respuesta no está en el contexto, di "No tengo suficiente información en la base de conocimiento".\n\nContexto:\n${context}\n\nPregunta: ${query}\n\nResponde en español y cita las fuentes usando [1], [2], etc.`;
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: prompt }], temperature: 0.2 }),
  });
  if (!response.ok) throw new Error(`Error de DeepSeek: ${response.statusText}`);
  const data = await response.json() as any;
  return { answer: data.choices[0].message.content, sources: chunks };
}
