// Importa el SDK de OpenAI (compatible con DeepSeek)
import OpenAI from 'openai';
// Importa fs para leer los documentos de la KB
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa el módulo de entorno para cargar la API key
import '../src/utils/env';

// Cliente de DeepSeek
const client = new OpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY,
});

// Modelo a usar
const MODEL = 'deepseek-flash';

// Función que lee todos los documentos de la KB
function loadKB(kbDir: string): string[] {
  const files = fs.readdirSync(kbDir).filter(f => f.endsWith('.md'));
  return files.map(f => fs.readFileSync(path.join(kbDir, f), 'utf-8'));
}

// Función que genera casos sintéticos con DeepSeek
async function generateSyntheticCases(kbDir: string, numCases: number): Promise<any[]> {
  // Lee los documentos de la KB
  const docs = loadKB(kbDir);
  
  // Construye el contexto con los primeros 5 documentos (para no exceder el límite de tokens)
  const context = docs.slice(0, 5).join('\n\n---\n\n');
  
  // Prompt para generar casos
  const prompt = `Eres un experto en QA que está construyendo un dataset de evaluación para un sistema RAG (Retrieval-Augmented Generation).

El sistema RAG responde preguntas sobre PetClinic (un sistema de gestión de clínica veterinaria) usando una base de conocimiento con documentos sobre pruebas de software, API, entornos, políticas de calidad, etc.

Genera ${numCases} casos de prueba en formato JSON. Cada caso debe tener:
- id: identificador único (formato: SYN-01, SYN-02, etc.)
- question: la pregunta que haría un usuario
- expected_answer: la respuesta correcta (o null si la pregunta no tiene respuesta en el contexto)
- expected_sources: array con los nombres de los documentos donde está la respuesta (ej: ["01-estrategia-automatizacion.md"])
- type: uno de estos tipos: "single-hop", "multi-hop", "unanswerable", "ambiguous"
- difficulty: "easy", "medium" o "hard"

Distribución deseada:
- 5 casos single-hop (respuesta en un solo documento)
- 3 casos multi-hop (respuesta en varios documentos)
- 2 casos unanswerable (la información no está en el contexto)
- 2 casos ambiguous (pregunta ambigua que necesita clarificación)

Responde SOLO con un JSON válido, sin texto adicional.

Contexto de los documentos:
${context.slice(0, 3000)}

Genera los ${numCases} casos ahora:`;

  // Llama a DeepSeek
  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: 'Eres un experto en QA que genera datasets de evaluación.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.7,
  });

  // Extrae la respuesta
  const raw = completion.choices[0]?.message?.content ?? '';
  
  // Busca el bloque JSON
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) {
    throw new Error('No se encontró JSON válido en la respuesta del modelo');
  }
  
  // Parsea el JSON
  const cases = JSON.parse(match[0]);
  
  return cases;
}

// Función principal
async function main(): Promise<void> {
  console.log('🤖 Generando 15 casos sintéticos con DeepSeek...');
  
  const cases = await generateSyntheticCases('kb', 15);
  
  console.log(`✅ Generados ${cases.length} casos`);
  console.log('Primeros 3 casos:');
  console.log(JSON.stringify(cases.slice(0, 3), null, 2));
  
  // Guarda los casos en un archivo temporal
  fs.writeFileSync('datasets/synthetic-cases-temp.json', JSON.stringify(cases, null, 2));
  console.log('💾 Casos guardados en datasets/synthetic-cases-temp.json');
  console.log('⚠️  IMPORTANTE: Revisa cada caso a mano antes de integrarlo al dataset dorado.');
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
