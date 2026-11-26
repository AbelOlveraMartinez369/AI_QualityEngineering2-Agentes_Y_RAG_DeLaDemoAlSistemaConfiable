// URL del servidor de Ollama
const OLLAMA_URL = 'http://localhost:11434/api/embeddings';

// Modelo de embeddings que usa Ollama
const MODEL = 'nomic-embed-text';

// Función que genera el embedding de un texto
export async function getEmbedding(text: string): Promise<number[]> {
  // Hace una petición POST a Ollama usando fetch nativo de Node
  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      prompt: text,
    }),
  });

  // Si la petición falla, lanza un error
  if (!response.ok) {
    throw new Error(`Error de Ollama: ${response.statusText}`);
  }

  // Convierte la respuesta a JSON
  const data = await response.json() as { embedding: number[] };

  // Devuelve el vector de embeddings
  return data.embedding;
}

// Función que genera embeddings para múltiples textos
export async function getEmbeddings(texts: string[]): Promise<number[][]> {
  // Array donde se guardan los embeddings
  const embeddings: number[][] = [];

  // Procesa cada texto uno por uno
  for (const text of texts) {
    // Genera el embedding
    const embedding = await getEmbedding(text);

    // Lo agrega al array
    embeddings.push(embedding);
  }

  // Devuelve todos los embeddings
  return embeddings;
}
