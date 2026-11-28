// Importa fs para leer el dataset
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa las funciones del RAG
import { loadAndChunkKB } from '../src/rag/chunker';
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

// URL del servidor de Ollama
const OLLAMA_URL = 'http://localhost:11434/api/embeddings';

// Modelos a comparar
const MODELS = ['nomic-embed-text', 'paraphrase-multilingual'];

// Función que genera el embedding de un texto con un modelo específico
async function getEmbedding(text: string, model: string): Promise<number[]> {
  // Hace una petición POST a Ollama
  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt: text, keep_alive: -1 }),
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

// Función que genera embeddings para múltiples textos con un modelo específico
async function getEmbeddings(texts: string[], model: string): Promise<number[][]> {
  // Array donde se guardan los embeddings
  const embeddings: number[][] = [];
  // Procesa cada texto uno por uno
  for (const text of texts) {
    // Genera el embedding
    const embedding = await getEmbedding(text, model);
    // Lo agrega al array
    embeddings.push(embedding);
  }
  // Devuelve todos los embeddings
  return embeddings;
}

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado
  const cases = JSON.parse(fs.readFileSync('datasets/rag-golden.json', 'utf-8')) as GoldenCase[];
  // Filtra solo los casos que tienen documentos correctos
  const evaluableCases = cases.filter(c => c.expected_sources.length > 0);
  
  console.log(`🧪 Experimento de embeddings con ${evaluableCases.length} casos...\n`);
  
  // Carga la KB
  console.log('Cargando base de conocimiento...');
  const chunks = loadAndChunkKB(path.resolve('kb'));
  
  // Resultados por modelo
  const resultsByModel = [];
  
  // Prueba cada modelo
  for (const model of MODELS) {
    console.log(`\n🤖 Modelo: ${model}`);
    
    // Genera embeddings con el modelo
    console.log('   Generando embeddings...');
    const embeddings = await getEmbeddings(chunks.map(c => c.content), model);
    
    // Construye el almacén vectorial
    const store = new VectorStore();
    chunks.forEach((chunk, i) => {
      store.addDocument(chunk, embeddings[i]);
    });
    
    // Evalúa cada caso
    const results = [];
    for (const c of evaluableCases) {
      // Genera el embedding de la pregunta con el modelo
      const queryEmbedding = await getEmbedding(c.question, model);
      // Recupera los top-3 documentos
      const retrievedChunks = store.search(queryEmbedding, 3);
      const retrievedSources = [...new Set(retrievedChunks.map(chunk => chunk.source))];
      // Calcula las métricas manualmente
      const hitAt3 = c.expected_sources.some(src => retrievedSources.includes(src)) ? 1 : 0;
      const recallAt3 = c.expected_sources.length === 0 ? 1 : c.expected_sources.filter(src => retrievedSources.includes(src)).length / c.expected_sources.length;
      const precisionAt3 = retrievedSources.length === 0 ? 0 : retrievedSources.filter(src => c.expected_sources.includes(src)).length / retrievedSources.length;
      let mrr = c.expected_sources.length === 0 ? 1 : 0;
      for (let i = 0; i < retrievedSources.length; i++) {
        if (c.expected_sources.includes(retrievedSources[i])) {
          mrr = 1 / (i + 1);
          break;
        }
      }
      results.push({ id: c.id, hit_at_k: hitAt3, recall_at_k: recallAt3, precision_at_k: precisionAt3, mrr });
    }
    
    // Calcula promedios
    const avgHitAt3 = results.reduce((sum, r) => sum + r.hit_at_k, 0) / results.length;
    const avgRecallAt3 = results.reduce((sum, r) => sum + r.recall_at_k, 0) / results.length;
    const avgPrecisionAt3 = results.reduce((sum, r) => sum + r.precision_at_k, 0) / results.length;
    const avgMRR = results.reduce((sum, r) => sum + r.mrr, 0) / results.length;
    
    // Guarda los resultados
    resultsByModel.push({
      model,
      hitAt3: avgHitAt3,
      recallAt3: avgRecallAt3,
      precisionAt3: avgPrecisionAt3,
      mrr: avgMRR,
    });
    
    // Muestra resultados
    console.log(`   Hit@3:     ${avgHitAt3.toFixed(3)} (${Math.round(avgHitAt3 * 100)}%)`);
    console.log(`   Recall@3:  ${avgRecallAt3.toFixed(3)} (${Math.round(avgRecallAt3 * 100)}%)`);
    console.log(`   Precision@3: ${avgPrecisionAt3.toFixed(3)} (${Math.round(avgPrecisionAt3 * 100)}%)`);
    console.log(`   MRR:       ${avgMRR.toFixed(3)}`);
  }
  
  // Muestra tabla comparativa
  console.log('\n📊 Tabla comparativa:');
  console.table(resultsByModel);
  
  // Guarda los resultados
  fs.writeFileSync('datasets/embeddings-experiment.json', JSON.stringify(resultsByModel, null, 2));
  console.log('\n💾 Resultados guardados en datasets/embeddings-experiment.json');
  
  // Decide el mejor modelo
  const best = resultsByModel.reduce((best, model) => 
    model.recallAt3 > best.recallAt3 ? model : best
  );
  console.log(`\n🏆 Mejor modelo: ${best.model} (Recall@3: ${best.recallAt3.toFixed(3)})`);
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});