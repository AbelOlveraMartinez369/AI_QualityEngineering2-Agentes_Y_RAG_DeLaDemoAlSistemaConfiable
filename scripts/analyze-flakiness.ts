// Importa fs para leer archivos del sistema
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';
// Importa el agente con grabación
import { runAgentWithRecording } from '../src/agent/agentLoopWithRecording';
// Importa el grabador de trayectorias
import { TrajectoryRecorder } from '../src/agent/trajectoryRecorder';
// Importa el evaluador de trayectorias
import { evaluateTrajectory } from '../src/eval/trajectoryEvaluator';

// Define la interfaz de un escenario del dataset dorado
interface GoldenTrajectory {
  id: string;
  question: string;
  expected_trajectory: {
    tools: string[];
    min_steps: number;
    max_steps: number;
    expected_arguments: Record<string, any>;
  };
  description: string;
}

// Número de repeticiones por escenario
const NUM_RUNS = 3;

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado de trayectorias
  const goldenCases = JSON.parse(
    fs.readFileSync('datasets/trajectory-golden.json', 'utf-8')
  ) as GoldenTrajectory[];
  
  console.log(`🔍 Analizando flakiness con ${NUM_RUNS} repeticiones por escenario...\n`);
  
  // Array de resultados
  const flakinessResults = [];
  
  // Analiza cada escenario
  for (const golden of goldenCases) {
    console.log(`\n📋 Escenario ${golden.id}: ${golden.question}`);
    
    // Array de puntajes de las N repeticiones
    const scores = [];
    
    // Repite N veces
    for (let run = 1; run <= NUM_RUNS; run++) {
      console.log(`   Ejecución ${run}/${NUM_RUNS}...`);
      
      // Crea un grabador nuevo para esta ejecución
      const recorder = new TrajectoryRecorder('trajectories');
      
      // Ejecuta el agente
      await runAgentWithRecording(golden.question, recorder);
      
      // Obtiene la última trayectoria
      const trajectories = recorder.getTrajectories();
      const trajectory = trajectories[trajectories.length - 1];
      
      // Evalúa la trayectoria
      const result = evaluateTrajectory(trajectory, golden);
      
      // Agrega el puntaje al array
      scores.push(result.score);
    }
    
    // Calcula el pass@k (k = NUM_RUNS)
    const passCount = scores.filter(s => s >= 0.67).length;
    const passAtK = passCount / NUM_RUNS;
    
    // Calcula la desviación estándar (medida de flakiness)
    const avgScore = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    const variance = scores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / scores.length;
    const stdDev = Math.sqrt(variance);
    
    // Agrega el resultado
    flakinessResults.push({
      id: golden.id,
      question: golden.question,
      scores,
      passAtK,
      avgScore,
      stdDev,
      is_flaky: stdDev > 0.3, // Umbral de flakiness
    });
    
    // Muestra el resultado
    console.log(`   Puntajes: ${scores.map(s => s.toFixed(2)).join(', ')}`);
    console.log(`   Pass@${NUM_RUNS}: ${passAtK.toFixed(2)}`);
    console.log(`   Desviación estándar: ${stdDev.toFixed(2)}`);
    console.log(`   ${stdDev > 0.3 ? '⚠️  FLAKY' : '✅ ESTABLE'}`);
  }
  
  // Calcula métricas globales
  const avgPassAtK = flakinessResults.reduce((sum, r) => sum + r.passAtK, 0) / flakinessResults.length;
  const flakyCount = flakinessResults.filter(r => r.is_flaky).length;
  
  // Muestra resumen
  console.log('\n📊 Resumen de flakiness:');
  console.log(`   Pass@${NUM_RUNS} promedio: ${(avgPassAtK * 100).toFixed(1)}%`);
  console.log(`   Escenarios flaky: ${flakyCount}/${flakinessResults.length}`);
  
  // Guarda los resultados
  fs.writeFileSync(
    'datasets/flakiness-results.json',
    JSON.stringify(flakinessResults, null, 2)
  );
  console.log('\n💾 Resultados guardados en datasets/flakiness-results.json');
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
