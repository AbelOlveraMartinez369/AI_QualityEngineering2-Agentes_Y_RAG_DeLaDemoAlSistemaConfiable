// Importa la interfaz Chunk
import { Chunk } from './chunker';
// Importa la función de embeddings
import { getEmbedding } from './embedder';
// Importa el almacén vectorial
import { VectorStore } from './vectorStore';

// Clase que recupera chunks relevantes para una pregunta
export class Retriever {
  // Constructor que recibe el almacén vectorial
  constructor(private store: VectorStore) {}
  
  // Método que busca los chunks más relevantes para una pregunta
  async retrieve(query: string, topK: number = 3): Promise<Chunk[]> {
    // Genera el embedding de la pregunta
    const queryEmbedding = await getEmbedding(query);
    
    // Busca los chunks más similares en el almacén
    return this.store.search(queryEmbedding, topK);
  }
}