// Importa la funcion que carga y divide la KB
import { loadAndChunkKB } from '../src/rag/chunker';
// Importa la funcion que genera un embedding
import { getEmbedding } from '../src/rag/embedder';
// Importa el almacen vectorial
import { VectorStore } from '../src/rag/vectorStore';
// Importa path para construir rutas
import path from 'path';

// Funcion principal
async function main() {
  // Carga la KB completa
  console.log('Cargando KB...');
  const chunks = loadAndChunkKB(path.resolve('kb'));
  console.log(`Chunks cargados: ${chunks.length}`);

  // Vectoriza solo los primeros 3 chunks para no tardar
  const store = new VectorStore();
  for (let i = 0; i < 3; i++) {
    const embedding = await getEmbedding(chunks[i].content);
    store.addDocument(chunks[i], embedding);
    console.log(`Chunk ${i + 1}: ${chunks[i].source}`);
  }

  // Pregunta de prueba contra esos 3 chunks
  const queryEmbedding = await getEmbedding('¿Cuáles son los criterios de salida?');
  const results = store.search(queryEmbedding, 2);
  console.log('Resultados de busqueda:');
  results.forEach((chunk, i) => {
    console.log(`  ${i + 1}. ${chunk.source} (chunk ${chunk.chunkIndex})`);
  });
}

// Ejecuta
main().catch(console.error);
