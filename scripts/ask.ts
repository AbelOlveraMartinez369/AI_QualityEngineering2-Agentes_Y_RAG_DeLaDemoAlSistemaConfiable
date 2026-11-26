// Importa las funciones del RAG
import { loadAndChunkKB } from '../src/rag/chunker';
import { getEmbeddings } from '../src/rag/embedder';
import { VectorStore } from '../src/rag/vectorStore';
import { Retriever } from '../src/rag/retriever';
import { generateAnswer } from '../src/rag/generator';
// Importa path para construir rutas
import path from 'path';

// Función principal
async function main() {
  // Obtiene la pregunta de los argumentos de la línea de comandos
  const query = process.argv.slice(2).join(' ');
  
  // Si no hay pregunta, muestra un mensaje de error
  if (!query) {
    console.error('Uso: npm run ask "¿tu pregunta?"');
    process.exit(1);
  }
  
  // Carga y divide la KB en chunks
  console.log('Cargando base de conocimiento...');
  const chunks = loadAndChunkKB(path.resolve('kb'));
  
  // Genera embeddings para todos los chunks
  console.log('Generando embeddings...');
  const embeddings = await getEmbeddings(chunks.map(c => c.content));
  
  // Construye el almacén vectorial
  const store = new VectorStore();
  chunks.forEach((chunk, i) => {
    store.addDocument(chunk, embeddings[i]);
  });
  
  // Crea el retriever
  const retriever = new Retriever(store);
  
  // Recupera los chunks relevantes
  console.log('Buscando documentos relevantes...');
  const relevantChunks = await retriever.retrieve(query, 3);
  
  // Genera la respuesta
  console.log('Generando respuesta...\n');
  const response = await generateAnswer(query, relevantChunks);
  
  // Muestra la respuesta
  console.log('Respuesta:');
  console.log(response.answer);
  console.log('\nFuentes:');
  response.sources.forEach((chunk, i) => {
    console.log(`  [${i + 1}] ${chunk.source}`);
  });
}

// Ejecuta la función principal
main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});