// Importa las funciones del RAG del Módulo 1
import { loadAndChunkKB } from '../../rag/chunker';
import { getEmbeddings } from '../../rag/embedder';
import { VectorStore } from '../../rag/vectorStore';
import { Retriever } from '../../rag/retriever';
import path from 'path';

// Define el esquema de la herramienta search_kb
export const searchKbSchema = {
  // Tipo de herramienta
  type: 'function' as const,
  // Datos de la función
  function: {
    // Nombre de la función (debe coincidir con el nombre en el código)
    name: 'search_kb',
    // Descripción de lo que hace la función
    description: 'Busca información en la base de conocimiento de PetClinic. Úsala cuando el usuario pregunte sobre políticas, procesos, API, entornos o cualquier tema documentado.',
    // Esquema de los parámetros en JSON Schema
    parameters: {
      // Tipo del esquema
      type: 'object',
      // Propiedades del esquema
      properties: {
        // Parámetro query: la pregunta del usuario
        query: {
          // Tipo del parámetro
          type: 'string',
          // Descripción del parámetro
          description: 'La pregunta o término de búsqueda del usuario',
        },
      },
      // Lista de propiedades requeridas
      required: ['query'],
    },
  },
};

// Cache del almacén vectorial para no regenerar embeddings en cada llamada
let cachedStore: VectorStore | null = null;

// Función que obtiene el almacén vectorial (con caché)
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

// Función que ejecuta la herramienta search_kb
export async function searchKb(query: string): Promise<string> {
  // Obtiene el almacén vectorial (con caché)
  const store = await getStore();
  // Crea el retriever
  const retriever = new Retriever(store);
  // Recupera los 3 chunks más relevantes
  const relevantChunks = await retriever.retrieve(query, 3);
  // Si no hay resultados, devuelve un mensaje claro
  if (relevantChunks.length === 0) {
    return 'No se encontró información relevante en la base de conocimiento.';
  }
  // Construye la respuesta con los chunks encontrados
  const results = relevantChunks.map((chunk, i) => {
    return `[${i + 1}] ${chunk.source}:\n${chunk.content}`;
  });
  // Devuelve los resultados separados por saltos de línea
  return results.join('\n\n---\n\n');
}
