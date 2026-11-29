
// Importa fs para leer el dataset
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa fetch para hacer peticiones HTTP a DeepSeek
// Importa las funciones del RAG
import { loadAndChunkKB } from '../src/rag/chunker';
import { getEmbeddings } from '../src/rag/embedder';
import { VectorStore } from '../src/rag/vectorStore';
import { Retriever } from '../src/rag/retriever';
import { generateAnswer } from '../src/rag/generator';
// Carga la API key de DeepSeek
import '../src/utils/env';

// Define la interfaz de un caso del dataset
interface GoldenCase {
  id: string;
  question: string;
  expected_answer: string | null;
  expected_sources: string[];
  type: string;
}

// Umbral mínimo de fidelidad (se puede cambiar con la variable MIN_FAITHFULNESS)
const MIN_FAITHFULNESS = Number(process.env.MIN_FAITHFULNESS ?? '0.8');

// URL de la API de DeepSeek
const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';

// Modelo de chat de DeepSeek
const MODEL = 'deepseek-flash';

// Función que usa DeepSeek como juez de fidelidad
async function judgeFaithfulness(
  question: string,
  answer: string,
  chunks: Array<{ content: string; source: string }>
): Promise<boolean> {
  // Construye el contexto con los chunks
  const context = chunks
    .map((chunk, i) => `[${i + 1}] ${chunk.source}:\n${chunk.content}`)
    .join('\n\n');

  // Prompt para el juez
  const prompt = `Eres un juez estricto de calidad de respuestas de un RAG.

Evalúa si la siguiente respuesta es FIEL al contexto proporcionado.

Criterios de fidelidad:
1. La respuesta debe basarse SOLO en la información del contexto.
2. La respuesta NO debe inventar datos, nombres o cifras que no aparezcan en el contexto.
3. Si la respuesta dice "no tengo suficiente información", es fiel (el RAG se abstuvo correctamente).

Responde SOLO con "SI" si la respuesta es fiel, o "NO" si no lo es.

Contexto:
${context}

Pregunta: ${question}

Respuesta a evaluar: ${answer}

¿Es fiel la respuesta? Responde SOLO con "SI" o "NO":`;

  // Llama a DeepSeek
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'user', content: prompt },
      ],
      temperature: 0,
    }),
  });

  // Si la petición falla, asume que no es fiel
  if (!response.ok) return false;

  // Convierte la respuesta a JSON
  const data = await response.json() as any;

  // Extrae la respuesta del juez
  const judgeAnswer = data.choices[0]?.message?.content?.trim().toUpperCase() ?? '';

  // Retorna true si el juez dijo "SI"
  return judgeAnswer === 'SI';
}

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado
  const cases = JSON.parse(fs.readFileSync('datasets/rag-golden.json', 'utf-8')) as GoldenCase[];
  // Filtra solo los casos que tienen documentos correctos (excluye unanswerable y adversarial)
  const evaluableCases = cases.filter(c => c.expected_sources.length > 0);
  
  console.log(`🚪 Puerta de calidad de la generación (${evaluableCases.length} casos)...\n`);
  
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
  
  // Crea el retriever
  const retriever = new Retriever(store);
  
  // Evalúa cada caso
  let faithfulCount = 0;
  for (const c of evaluableCases) {
    // Recupera los chunks relevantes
    const relevantChunks = await retriever.retrieve(c.question, 3);
    // Genera la respuesta
    const response = await generateAnswer(c.question, relevantChunks);
    // Usa DeepSeek como juez de fidelidad
    const isFaithful = await judgeFaithfulness(c.question, response.answer, relevantChunks);
    if (isFaithful) faithfulCount++;
  }
  
  // Calcula la fidelidad
  const faithfulness = faithfulCount / evaluableCases.length;
  
  // Muestra resultados
  console.log(`\n📊 Fidelidad: ${faithfulness.toFixed(3)} (${Math.round(faithfulness * 100)}%)`);
  console.log(`   Umbral mínimo: ${MIN_FAITHFULNESS} (${Math.round(MIN_FAITHFULNESS * 100)}%)`);
  
  // Decide si pasa o falla
  if (faithfulness < MIN_FAITHFULNESS) {
    console.error(`\n❌ FALLA: Fidelidad por debajo del umbral (${faithfulness.toFixed(3)} < ${MIN_FAITHFULNESS})`);
    process.exit(1);
  } else {
    console.log(`\n✅ PASA: Fidelidad cumple el umbral (${faithfulness.toFixed(3)} >= ${MIN_FAITHFULNESS})`);
    process.exit(0);
  }
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});