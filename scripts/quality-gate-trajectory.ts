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

// Presupuestos (se pueden cambiar con variables de entorno)
const BUDGETS = {
  // Máximo número de pasos por escenario
  max_steps: Number(process.env.MAX_STEPS ?? '3'),
  // Máxima latencia total en milisegundos (30 segundos)
  max_latency_ms: Number(process.env.MAX_LATENCY_MS ?? '30000'),
  // Puntaje mínimo promedio
  min_avg_score: Number(process.env.MIN_AVG_SCORE ?? '0.67'),
};

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado de trayectorias
  const goldenCases = JSON.parse(
    fs.readFileSync('datasets/trajectory-golden.json', 'utf-8')
  ) as GoldenTrajectory[];
  
  console.log(`🚪 Puerta de calidad de trayectoria (${goldenCases.length} escenarios)...\n`);
  console.log(`   Presupuestos:`);
  console.log(`   - Máximo pasos: ${BUDGETS.max_steps}`);
  console.log(`   - Máxima latencia: ${BUDGETS.max_latency_ms}ms`);
  console.log(`   - Puntaje mínimo: ${BUDGETS.min_avg_score}\n`);
  
  // Crea el grabador de trayectorias
  const recorder = new TrajectoryRecorder('trajectories');
  
  // Array de resultados
  const results = [];
  
  // Evalúa cada escenario
  for (const golden of goldenCases) {
    console.log(`\n📋 Escenario ${golden.id}: ${golden.question}`);
    
    // Marca el tiempo de inicio
    const startTime = Date.now();
    
    // Ejecuta el agente con grabación
    const response = await runAgentWithRecording(golden.question, recorder);
    
    // Calcula la latencia
    const latencyMs = Date.now() - startTime;
    
    // Obtiene la última trayectoria
    const trajectories = recorder.getTrajectories();
    const trajectory = trajectories[trajectories.length - 1];
    
    // Evalúa la trayectoria
    const result = evaluateTrajectory(trajectory, golden);
    
    // Verifica los presupuestos
    const within_step_budget = trajectory.totalSteps <= BUDGETS.max_steps;
    const within_latency_budget = latencyMs <= BUDGETS.max_latency_ms;
    
    // Agrega el resultado
    results.push({
      ...result,
      latency_ms: latencyMs,
      within_step_budget,
      within_latency_budget,
    });
    
    // Muestra el resultado
    console.log(`   Puntaje: ${result.score.toFixed(2)}`);
    console.log(`   Pasos: ${trajectory.totalSteps} (máx: ${BUDGETS.max_steps})`);
    console.log(`   Latencia: ${latencyMs}ms (máx: ${BUDGETS.max_latency_ms}ms)`);
    console.log(`   ${result.score >= BUDGETS.min_avg_score && within_step_budget && within_latency_budget ? '✅ PASA' : '❌ FALLA'}`);
  }
  
  // Calcula métricas globales
  const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
  const passRate = results.filter(r => 
    r.score >= BUDGETS.min_avg_score && 
    r.within_step_budget && 
    r.within_latency_budget
  ).length / results.length;
  
  // Muestra resumen
  console.log('\n📊 Resumen:');
  console.log(`   Puntaje promedio: ${avgScore.toFixed(2)} (mínimo: ${BUDGETS.min_avg_score})`);
  console.log(`   Tasa de aprobación: ${(passRate * 100).toFixed(1)}%`);
  
  // Decide si pasa o falla
  if (avgScore < BUDGETS.min_avg_score || passRate < 0.8) {
    console.error(`\n❌ FALLA: La puerta de calidad no se cumple`);
    process.exit(1);
  } else {
    console.log(`\n✅ PASA: La puerta de calidad se cumple`);
    process.exit(0);
  }
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
