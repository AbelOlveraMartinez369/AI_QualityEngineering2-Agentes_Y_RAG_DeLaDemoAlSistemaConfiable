
// Importa fs para leer el dataset y los documentos
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa las funciones del RAG
import { splitIntoChunks } from '../src/rag/chunker';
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

// Define la interfaz de un chunk
interface Chunk {
  id: string;
  content: string;
  source: string;
  chunkIndex: number;
}

// Configuraciones de chunking a probar
const CONFIGURATIONS = [
  { chunkSize: 250, overlap: 25, name: '250/25' },
  { chunkSize: 500, overlap: 50, name: '500/50' },
  { chunkSize: 1000, overlap: 100, name: '1000/100' },
];

// Función que carga documentos y los divide con una configuración específica
function loadAndChunkWithConfig(kbDir: string, chunkSize: number, overlap: number): Chunk[] {
  // Lee todos los archivos .md de la carpeta kb/
  const files = fs.readdirSync(kbDir).filter(f => f.endsWith('.md'));
  // Array donde se guardan todos los chunks
  const allChunks: Chunk[] = [];
  // Procesa cada archivo
  for (const file of files) {
    // Lee el contenido del archivo
    const content = fs.readFileSync(path.join(kbDir, file), 'utf-8');
    // Divide el contenido en chunks con la configuración dada
    const chunks = splitIntoChunks(content, chunkSize, overlap);
    // Agrega cada chunk al array global
    chunks.forEach((chunk, index) => {
      allChunks.push({
        id: `${file}-chunk-${index}`,
        content: chunk,
        source: file,
        chunkIndex: index,
      });
    });
  }
  // Devuelve todos los chunks
  return allChunks;
}

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado
  const cases = JSON.parse(fs.readFileSync('datasets/rag-golden.json', 'utf-8')) as GoldenCase[];
  // Filtra solo los casos que tienen documentos correctos
  const evaluableCases = cases.filter(c => c.expected_sources.length > 0);
  
  console.log(`🧪 Experimento de chunking con ${evaluableCases.length} casos...\n`);
  
  // Resultados por configuración
  const resultsByConfig = [];
  
  // Prueba cada configuración
  for (const config of CONFIGURATIONS) {
    console.log(`\n📏 Configuración: ${config.name} (chunkSize=${config.chunkSize}, overlap=${config.overlap})`);
    
    // Carga la KB con la configuración
    const chunks = loadAndChunkWithConfig(path.resolve('kb'), config.chunkSize, config.overlap);
    console.log(`   ${chunks.length} chunks generados`);
    
    // Genera embeddings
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
    
    // Guarda los resultados
    resultsByConfig.push({
      config: config.name,
      chunkSize: config.chunkSize,
      overlap: config.overlap,
      numChunks: chunks.length,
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
  console.table(resultsByConfig);
  
  // Guarda los resultados
  fs.writeFileSync('datasets/chunking-experiment.json', JSON.stringify(resultsByConfig, null, 2));
  console.log('\n💾 Resultados guardados en datasets/chunking-experiment.json');
  
  // Decide la mejor configuración
  const best = resultsByConfig.reduce((best, config) => 
    config.recallAt3 > best.recallAt3 ? config : best
  );
  console.log(`\n🏆 Mejor configuración: ${best.config} (Recall@3: ${best.recallAt3.toFixed(3)})`);
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});