// Importa la interfaz Chunk
import { Chunk } from './chunker';
// Carga la API key de DeepSeek
import '../utils/env';

// URL de la API de DeepSeek
const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';

// Modelo de chat de DeepSeek (verificado: deepseek-flash)
const MODEL = 'deepseek-flash';

// Define la interfaz de una respuesta del RAG
export interface RAGResponse {
  // La respuesta generada
  answer: string;
  // Los chunks usados como contexto
  sources: Chunk[];
}

// Función que genera una respuesta usando DeepSeek y los chunks recuperados
export async function generateAnswer(
  query: string,
  chunks: Chunk[]
): Promise<RAGResponse> {
  // Construye el contexto con los chunks
  const context = chunks
    .map((chunk, i) => `[${i + 1}] ${chunk.source}:\n${chunk.content}`)
    .join('\n\n');

  // Construye el prompt para DeepSeek
  const prompt = `Eres un asistente de QA para PetClinic. Responde la pregunta del usuario usando SOLO la información proporcionada en el contexto. Si la respuesta no está en el contexto, di "No tengo suficiente información en la base de conocimiento".

Contexto:
${context}

Pregunta: ${query}

Responde en español y cita las fuentes usando [1], [2], etc.`;

  // Hace una petición POST a DeepSeek usando fetch nativo de Node
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
    }),
  });

  // Si la petición falla, lanza un error
  if (!response.ok) {
    throw new Error(`Error de DeepSeek: ${response.statusText}`);
  }

  // Convierte la respuesta a JSON
  const data = await response.json() as any;

  // Extrae la respuesta del modelo
  const answer = data.choices[0].message.content;

  // Devuelve la respuesta y las fuentes
  return { answer, sources: chunks };
}
