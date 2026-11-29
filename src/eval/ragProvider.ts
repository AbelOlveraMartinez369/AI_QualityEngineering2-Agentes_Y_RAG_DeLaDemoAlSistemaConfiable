
// Importa fs para leer archivos del sistema
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa las funciones del RAG del Módulo 1
import { loadAndChunkKB } from '../rag/chunker';
import { getEmbeddings } from '../rag/embedder';
import { VectorStore } from '../rag/vectorStore';
import { Retriever } from '../rag/retriever';
import { generateAnswer } from '../rag/generator';

// Variable para cachear el almacén vectorial (no regenerar embeddings en cada pregunta)
let cachedStore: VectorStore | null = null;

// Función que carga la KB y construye el almacén vectorial (solo la primera vez)
async function getStore(): Promise<VectorStore> {
  // Si ya está en caché, lo reutiliza
  if (cachedStore) return cachedStore;
  // Carga la KB desde la carpeta kb/
  const chunks = loadAndChunkKB(path.resolve('kb'));
  // Genera embeddings para todos los chunks
  const embeddings = await getEmbeddings(chunks.map(c => c.content));
  // Construye el almacén vectorial
  const store = new VectorStore();
  chunks.forEach((chunk, i) => {
    store.addDocument(chunk, embeddings[i]);
  });
  // Guarda en caché
  cachedStore = store;
  // Devuelve el almacén
  return store;
}

// Promptfoo exige una CLASE con método callApi, NO una función async
export default class RagProvider {
  // Método que Promptfoo llama para cada pregunta
  async callApi(prompt: string): Promise<{ output: string }> {
    // Obtiene el almacén vectorial (con caché)
    const store = await getStore();
    // Crea el retriever
    const retriever = new Retriever(store);
    // Recupera los 3 chunks más relevantes
    const relevantChunks = await retriever.retrieve(prompt, 3);
    // Genera la respuesta con DeepSeek
    const response = await generateAnswer(prompt, relevantChunks);
    // Devuelve el formato que Promptfoo espera: { output: string }
    return { output: response.answer };
  }
}