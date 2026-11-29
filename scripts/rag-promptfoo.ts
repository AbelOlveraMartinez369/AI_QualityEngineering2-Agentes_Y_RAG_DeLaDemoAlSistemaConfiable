
// Importa las funciones del RAG
import { loadAndChunkKB } from '../src/rag/chunker';
import { getEmbeddings } from '../src/rag/embedder';
import { VectorStore } from '../src/rag/vectorStore';
import { Retriever } from '../src/rag/retriever';
import { generateAnswer } from '../src/rag/generator';
import path from 'path';

// Lee la pregunta de los argumentos de la línea de comandos
const query = process.argv.slice(2).join(' ');

// Si no hay pregunta, termina
if (!query) {
  console.error('Uso: npx tsx scripts/rag-promptfoo.ts "tu pregunta"');
  process.exit(1);
}

// Función principal
async function main() {
  // Carga la KB
  const chunks = loadAndChunkKB(path.resolve('kb'));
  // Genera embeddings
  const embeddings = await getEmbeddings(chunks.map(c => c.content));
  // Construye el almacén vectorial
  const store = new VectorStore();
  chunks.forEach((chunk, i) => {
    store.addDocument(chunk, embeddings[i]);
  });
  // Crea el retriever
  const retriever = new Retriever(store);
  // Recupera los chunks relevantes
  const relevantChunks = await retriever.retrieve(query, 3);
  // Genera la respuesta
  const response = await generateAnswer(query, relevantChunks);
  // Imprime SOLO la respuesta (Promptfoo usa stdout)
  console.log(response.answer);
}

// Ejecuta
main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});