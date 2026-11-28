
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

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado
  const cases = JSON.parse(fs.readFileSync('datasets/rag-golden.json', 'utf-8')) as GoldenCase[];
  // Filtra solo los casos que tienen documentos correctos (excluye unanswerable y adversarial)
  const evaluableCases = cases.filter(c => c.expected_sources.length > 0);
  
  console.log(`🔍 Evaluando retrieval en ${evaluableCases.length} casos...\n`);
  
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
  const avgHitAt3 = results.reduce((sum, r) => sum + r.hit_at_k, 0) / results.length;
  const avgRecallAt3 = results.reduce((sum, r) => sum + r.recall_at_k, 0) / results.length;
  const avgPrecisionAt3 = results.reduce((sum, r) => sum + r.precision_at_k, 0) / results.length;
  const avgMRR = results.reduce((sum, r) => sum + r.mrr, 0) / results.length;
  
  // Muestra resultados
  console.log('\n📊 Resultados:');
  console.log(`   Hit@3:     ${avgHitAt3.toFixed(3)} (${Math.round(avgHitAt3 * 100)}%)`);
  console.log(`   Recall@3:  ${avgRecallAt3.toFixed(3)} (${Math.round(avgRecallAt3 * 100)}%)`);
  console.log(`   Precision@3: ${avgPrecisionAt3.toFixed(3)} (${Math.round(avgPrecisionAt3 * 100)}%)`);
  console.log(`   MRR:       ${avgMRR.toFixed(3)}`);
  
  // Guarda los resultados en un archivo
  fs.writeFileSync('datasets/retrieval-results.json', JSON.stringify(results, null, 2));
  console.log('\n💾 Resultados guardados en datasets/retrieval-results.json');
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});