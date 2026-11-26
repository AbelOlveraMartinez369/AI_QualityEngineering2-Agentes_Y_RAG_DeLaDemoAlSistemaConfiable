import { Chunk } from './chunker';
export interface VectorDocument { chunk: Chunk; embedding: number[]; }
export function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0, magnitudeA = 0, magnitudeB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]; magnitudeA += a[i] * a[i]; magnitudeB += b[i] * b[i];
  }
  magnitudeA = Math.sqrt(magnitudeA); magnitudeB = Math.sqrt(magnitudeB);
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
}
export class VectorStore {
  private documents: VectorDocument[] = [];
  addDocument(chunk: Chunk, embedding: number[]): void { this.documents.push({ chunk, embedding }); }
  search(queryEmbedding: number[], topK: number = 3): Chunk[] {
    const similarities = this.documents.map(doc => ({ chunk: doc.chunk, similarity: cosineSimilarity(queryEmbedding, doc.embedding) }));
    similarities.sort((a, b) => b.similarity - a.similarity);
    return similarities.slice(0, topK).map(s => s.chunk);
  }
  size(): number { return this.documents.length; }
}
