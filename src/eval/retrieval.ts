
// Importa la interfaz Chunk del chunker
import { Chunk } from '../rag/chunker';
// Importa la función de embeddings
import { getEmbedding } from '../rag/embedder';
// Importa el almacén vectorial
import { VectorStore } from '../rag/vectorStore';

// Define la interfaz de un caso del dataset dorado
interface GoldenCase {
  // ID único del caso
  id: string;
  // Pregunta
  question: string;
  // Documentos correctos (ground truth)
  expected_sources: string[];
  // Tipo de pregunta
  type: string;
}

// Define la interfaz de un resultado de evaluación
interface RetrievalResult {
  // ID del caso
  id: string;
  // Pregunta
  question: string;
  // Documentos correctos
  expected_sources: string[];
  // Documentos recuperados
  retrieved_sources: string[];
  // Hit@k (1 si al menos un correcto está en los recuperados)
  hit_at_k: number;
  // Recall@k (fracción de correctos recuperados)
  recall_at_k: number;
  // Precision@k (fracción de recuperados que son correctos)
  precision_at_k: number;
  // MRR (inverso del rango del primer correcto)
  mrr: number;
}

// Función que calcula hit@k
function hitAtK(expected: string[], retrieved: string[]): number {
  // Verifica si al menos un documento correcto está en los recuperados
  return expected.some(src => retrieved.includes(src)) ? 1 : 0;
}

// Función que calcula recall@k
function recallAtK(expected: string[], retrieved: string[]): number {
  // Si no hay documentos correctos, retorna 1 (caso unanswerable)
  if (expected.length === 0) return 1;
  // Cuenta cuántos documentos correctos están en los recuperados
  const correct = expected.filter(src => retrieved.includes(src)).length;
  // Retorna la fracción
  return correct / expected.length;
}

// Función que calcula precision@k
function precisionAtK(expected: string[], retrieved: string[]): number {
  // Si no hay documentos recuperados, retorna 0
  if (retrieved.length === 0) return 0;
  // Cuenta cuántos documentos recuperados son correctos
  const correct = retrieved.filter(src => expected.includes(src)).length;
  // Retorna la fracción
  return correct / retrieved.length;
}

// Función que calcula MRR (Mean Reciprocal Rank)
function mrr(expected: string[], retrieved: string[]): number {
  // Si no hay documentos correctos, retorna 1 (caso unanswerable)
  if (expected.length === 0) return 1;
  // Busca el primer documento correcto en los recuperados
  for (let i = 0; i < retrieved.length; i++) {
    // Si el documento recuperado está en los correctos
    if (expected.includes(retrieved[i])) {
      // Retorna el inverso del rango (posición + 1)
      return 1 / (i + 1);
    }
  }
  // Si no hay ningún correcto, retorna 0
  return 0;
}

// Función que evalúa el retrieval de un caso
export async function evaluateRetrieval(
  // Caso del dataset dorado
  testCase: GoldenCase,
  // Almacén vectorial
  store: VectorStore,
  // Número de documentos a recuperar
  topK: number = 3
): Promise<RetrievalResult> {
  // Genera el embedding de la pregunta
  const queryEmbedding = await getEmbedding(testCase.question);
  // Recupera los top-k documentos más similares
  const retrievedChunks = store.search(queryEmbedding, topK);
  // Extrae los nombres de los documentos recuperados (sin duplicados)
  const retrievedSources = [...new Set(retrievedChunks.map(chunk => chunk.source))];
  // Calcula las métricas
  return {
    id: testCase.id,
    question: testCase.question,
    expected_sources: testCase.expected_sources,
    retrieved_sources: retrievedSources,
    hit_at_k: hitAtK(testCase.expected_sources, retrievedSources),
    recall_at_k: recallAtK(testCase.expected_sources, retrievedSources),
    precision_at_k: precisionAtK(testCase.expected_sources, retrievedSources),
    mrr: mrr(testCase.expected_sources, retrievedSources),
  };
}