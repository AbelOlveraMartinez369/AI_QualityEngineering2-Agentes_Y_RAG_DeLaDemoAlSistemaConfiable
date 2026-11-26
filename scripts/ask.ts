import { loadAndChunkKB } from '../src/rag/chunker';
import { getEmbeddings } from '../src/rag/embedder';
import { VectorStore } from '../src/rag/vectorStore';
import { Retriever } from '../src/rag/retriever';
import { generateAnswer } from '../src/rag/generator';
import path from 'path';

async function main() {
  const query = process.argv.slice(2).join(' ');
  if (!query) { console.error('Uso: npm run ask "¿tu pregunta?"'); process.exit(1); }
  
  console.log('Cargando base de conocimiento...');
  const chunks = loadAndChunkKB(path.resolve('kb'));
  
  console.log('Generando embeddings...');
  const embeddings = await getEmbeddings(chunks.map(c => c.content));
  
  const store = new VectorStore();
  chunks.forEach((chunk, i) => { store.addDocument(chunk, embeddings[i]); });
  
  const retriever = new Retriever(store);
  console.log('Buscando documentos relevantes...');
  const relevantChunks = await retriever.retrieve(query, 3);
  
  console.log('Generando respuesta...\n');
  const response = await generateAnswer(query, relevantChunks);
  
  console.log('Respuesta:');
  console.log(response.answer);
  console.log('\nFuentes:');
  response.sources.forEach((chunk, i) => { console.log(`  [${i + 1}] ${chunk.source}`); });
}

main().catch((error) => { console.error('Error:', error.message); process.exit(1); });
