import { Chunk } from './chunker';
import { getEmbedding } from './embedder';
import { VectorStore } from './vectorStore';
export class Retriever {
  constructor(private store: VectorStore) {}
  async retrieve(query: string, topK: number = 3): Promise<Chunk[]> {
    const queryEmbedding = await getEmbedding(query);
    return this.store.search(queryEmbedding, topK);
  }
}
