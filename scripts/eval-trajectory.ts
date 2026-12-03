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

// Función principal
async function main(): Promise<void> {
  // Lee el dataset dorado de trayectorias
  const goldenCases = JSON.parse(
    fs.readFileSync('datasets/trajectory-golden.json', 'utf-8')
  ) as GoldenTrajectory[];
  
  console.log(`🔍 Evaluando trayectorias en ${goldenCases.length} escenarios...\n`);
  
  // Crea el grabador de trayectorias
  const recorder = new TrajectoryRecorder('trajectories');
  
  // Array de resultados
  const results = [];
  
  // Evalúa cada escenario
  for (const golden of goldenCases) {
    console.log(`\n📋 Escenario ${golden.id}: ${golden.question}`);
    console.log(`   Descripción: ${golden.description}`);
    
    // Ejecuta el agente con grabación
    const response = await runAgentWithRecording(golden.question, recorder);
    
    // Obtiene la última trayectoria grabada
    const trajectories = recorder.getTrajectories();
    const trajectory = trajectories[trajectories.length - 1];
    
    // Evalúa la trayectoria contra lo esperado
    const result = evaluateTrajectory(trajectory, golden);
    
    // Agrega el resultado al array
    results.push(result);
    
    // Muestra el resultado
    console.log(`   ✅ Herramientas correctas: ${result.correct_tools}`);
    console.log(`   ✅ Dentro de presupuesto: ${result.within_step_budget}`);
    console.log(`   ✅ Argumentos razonables: ${result.reasonable_arguments}`);
    console.log(`   📊 Puntaje: ${result.score.toFixed(2)}`);
    if (result.reason) {
      console.log(`   ⚠️  Razón: ${result.reason}`);
    }
  }
  
  // Calcula promedios
  const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
  const passRate = results.filter(r => r.score >= 0.67).length / results.length;
  
  // Muestra resumen
  console.log('\n📊 Resumen:');
  console.log(`   Puntaje promedio: ${avgScore.toFixed(2)}`);
  console.log(`   Tasa de aprobación (score >= 0.67): ${(passRate * 100).toFixed(1)}%`);
  
  // Guarda los resultados
  fs.writeFileSync(
    'datasets/trajectory-results.json',
    JSON.stringify(results, null, 2)
  );
  console.log('\n💾 Resultados guardados en datasets/trajectory-results.json');
}

// Ejecuta
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
