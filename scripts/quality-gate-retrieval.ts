
// Importa fs para leer el dataset
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa las funciones del RAG
import { loadAndChunkKB } from '../src/rag/chunker';
import { getEmbeddings } from '../src/rag/embedder';
import { VectorStore } from '../src/rag/vectorStore';
// Importa la función de evaluación
import { evaluateRetrieval } from '../src/eval/retrieval';

// Define la interfaz de un caso del dataset
interface GoldenCase {
  id: string;
  question: string;
  expected_sources: string[];
  type: string;
}

// Umbral mínimo de Recall@3 (se puede cambiar con la variable MIN_RECALL_AT_3)
const MIN_RECALL_AT_3 = Number(process.env.MIN_RECALL_AT_3 ?? '0.7');

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado
  const cases = JSON.parse(fs.readFileSync('datasets/rag-golden.json', 'utf-8')) as GoldenCase[];
  // Filtra solo los casos que tienen documentos correctos
  const evaluableCases = cases.filter(c => c.expected_sources.length > 0);
  
  console.log(`🚪 Puerta de calidad del retrieval (${evaluableCases.length} casos)...\n`);
  
  // Carga la KB
  console.log('Cargando base de conocimiento...');
  const chunks = loadAndChunkKB(path.resolve('kb'));
  
  // Genera embeddings
  console.log('Generando embeddings...');
  const embeddings = await getEmbeddings(chunks.map(c => c.content));
  
  // Construye el almacén vectorial
  const store = new VectorStore();
  chunks.forEach((chunk, i) => {
    store.addDocument(chunk, embeddings[i]);
  });
  
  // Evalúa cada caso
  const results = [];
  for (const c of evaluableCases) {
    const result = await evaluateRetrieval(c, store, 3);
    results.push(result);
  }
  
  // Calcula promedios
  const avgRecallAt3 = results.reduce((sum, r) => sum + r.recall_at_k, 0) / results.length;
  
  // Muestra resultados
  console.log(`\n📊 Recall@3: ${avgRecallAt3.toFixed(3)} (${Math.round(avgRecallAt3 * 100)}%)`);
  console.log(`   Umbral mínimo: ${MIN_RECALL_AT_3} (${Math.round(MIN_RECALL_AT_3 * 100)}%)`);
  
  // Decide si pasa o falla
  if (avgRecallAt3 < MIN_RECALL_AT_3) {
    console.error(`\n❌ FALLA: Recall@3 por debajo del umbral (${avgRecallAt3.toFixed(3)} < ${MIN_RECALL_AT_3})`);
    process.exit(1);
  } else {
    console.log(`\n✅ PASA: Recall@3 cumple el umbral (${avgRecallAt3.toFixed(3)} >= ${MIN_RECALL_AT_3})`);
    process.exit(0);
  }
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
