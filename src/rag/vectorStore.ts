// Importa la interfaz Chunk del chunker
import { Chunk } from './chunker';

// Define la interfaz de un documento vectorizado
export interface VectorDocument {
  // El chunk original
  chunk: Chunk;
  // El vector de embeddings
  embedding: number[];
}

// Función que calcula la similitud coseno entre dos vectores
export function cosineSimilarity(a: number[], b: number[]): number {
  // Producto punto de los dos vectores
  let dotProduct = 0;
  
  // Magnitud del vector a
  let magnitudeA = 0;
  
  // Magnitud del vector b
  let magnitudeB = 0;
  
  // Calcula el producto punto y las magnitudes
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }
  
  // Calcula las magnitudes finales (raíz cuadrada)
  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);
  
  // Si alguna magnitud es cero, devuelve 0 (no hay similitud)
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  
  // Devuelve la similitud coseno (entre -1 y 1)
  return dotProduct / (magnitudeA * magnitudeB);
}

// Clase que representa el almacén vectorial en memoria
export class VectorStore {
  // Array donde se guardan los documentos vectorizados
  private documents: VectorDocument[] = [];
  
  // Método que agrega un documento al almacén
  addDocument(chunk: Chunk, embedding: number[]): void {
    // Agrega el documento al array
    this.documents.push({ chunk, embedding });
  }
  
  // Método que busca los chunks más similares a una pregunta
  search(queryEmbedding: number[], topK: number = 3): Chunk[] {
    // Calcula la similitud de cada documento con la pregunta
    const similarities = this.documents.map(doc => ({
      chunk: doc.chunk,
      similarity: cosineSimilarity(queryEmbedding, doc.embedding),
    }));
    
    // Ordena por similitud (de mayor a menor)
    similarities.sort((a, b) => b.similarity - a.similarity);
    
    // Devuelve los topK chunks más similares
    return similarities.slice(0, topK).map(s => s.chunk);
  }
  
  // Método que devuelve el número de documentos en el almacén
  size(): number {
    // Devuelve la longitud del array
    return this.documents.length;
  }
}