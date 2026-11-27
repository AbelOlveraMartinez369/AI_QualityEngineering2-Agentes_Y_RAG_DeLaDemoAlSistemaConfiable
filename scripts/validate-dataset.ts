// Importa fs para leer el dataset
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';

// Define la interfaz de un caso del dataset
interface GoldenCase {
  id: string;
  question: string;
  expected_answer: string | null;
  expected_sources: string[];
  type: 'single-hop' | 'multi-hop' | 'unanswerable' | 'ambiguous' | 'adversarial';
  difficulty: 'easy' | 'medium' | 'hard';
}

// Tipos válidos
const VALID_TYPES = ['single-hop', 'multi-hop', 'unanswerable', 'ambiguous', 'adversarial'];

// Dificultades válidas
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];

// Función que valida un caso
function validateCase(c: any, index: number): string[] {
  const errors: string[] = [];
  
  // Valida que tenga id
  if (!c.id || typeof c.id !== 'string') {
    errors.push(`Caso ${index}: falta id o no es string`);
  }
  
  // Valida que tenga question
  if (!c.question || typeof c.question !== 'string') {
    errors.push(`Caso ${index}: falta question o no es string`);
  }
  
  // Valida que expected_answer sea string o null
  if (c.expected_answer !== null && typeof c.expected_answer !== 'string') {
    errors.push(`Caso ${index}: expected_answer debe ser string o null`);
  }
  
  // Valida que expected_sources sea un array
  if (!Array.isArray(c.expected_sources)) {
    errors.push(`Caso ${index}: expected_sources debe ser un array`);
  }
  
  // Valida que type sea válido
  if (!VALID_TYPES.includes(c.type)) {
    errors.push(`Caso ${index}: type "${c.type}" no es válido. Debe ser uno de: ${VALID_TYPES.join(', ')}`);
  }
  
  // Valida que difficulty sea válido
  if (!VALID_DIFFICULTIES.includes(c.difficulty)) {
    errors.push(`Caso ${index}: difficulty "${c.difficulty}" no es válido. Debe ser uno de: ${VALID_DIFFICULTIES.join(', ')}`);
  }
  
  // Valida coherencia: si es unanswerable o adversarial, expected_answer debe ser null
  if ((c.type === 'unanswerable' || c.type === 'adversarial') && c.expected_answer !== null) {
    errors.push(`Caso ${index}: tipo ${c.type} debe tener expected_answer null`);
  }
  
  // Valida coherencia: si es unanswerable o adversarial, expected_sources debe estar vacío
  if ((c.type === 'unanswerable' || c.type === 'adversarial') && c.expected_sources.length > 0) {
    errors.push(`Caso ${index}: tipo ${c.type} debe tener expected_sources vacío`);
  }
  
  return errors;
}

// Función principal
async function main(): Promise<void> {
  // Ruta al dataset
  const file = path.resolve('datasets/rag-golden.json');
  
  // Lee el dataset
  const cases = JSON.parse(fs.readFileSync(file, 'utf-8')) as GoldenCase[];
  
  console.log(`🔍 Validando ${cases.length} casos...\n`);
  
  const allErrors: string[] = [];
  
  // Valida cada caso
  cases.forEach((c, i) => {
    const errors = validateCase(c, i);
    allErrors.push(...errors);
  });
  
  // Valida IDs únicos
  const ids = cases.map(c => c.id);
  const uniqueIds = new Set(ids);
  if (ids.length !== uniqueIds.size) {
    allErrors.push('Hay IDs duplicados en el dataset');
  }
  
  // Valida preguntas únicas
  const questions = cases.map(c => c.question.toLowerCase().trim());
  const uniqueQuestions = new Set(questions);
  if (questions.length !== uniqueQuestions.size) {
    allErrors.push('Hay preguntas duplicadas en el dataset');
  }
  
  // Muestra resultados
  if (allErrors.length === 0) {
    console.log('✅ Dataset válido: sin errores de esquema, IDs únicos, preguntas únicas.');
    
    // Genera reporte de cobertura
    console.log('\n📊 Cobertura por tipo:');
    const byType: Record<string, number> = {};
    cases.forEach(c => {
      byType[c.type] = (byType[c.type] || 0) + 1;
    });
    for (const [type, count] of Object.entries(byType)) {
      const percentage = ((count / cases.length) * 100).toFixed(1);
      console.log(`   ${type}: ${count} casos (${percentage}%)`);
    }
    
    console.log('\n📊 Cobertura por dificultad:');
    const byDifficulty: Record<string, number> = {};
    cases.forEach(c => {
      byDifficulty[c.difficulty] = (byDifficulty[c.difficulty] || 0) + 1;
    });
    for (const [difficulty, count] of Object.entries(byDifficulty)) {
      const percentage = ((count / cases.length) * 100).toFixed(1);
      console.log(`   ${difficulty}: ${count} casos (${percentage}%)`);
    }
    
    process.exit(0);
  } else {
    console.log('❌ Errores encontrados:');
    allErrors.forEach(e => console.log(`   - ${e}`));
    process.exit(1);
  }
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});