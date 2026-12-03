// Importa los tipos de trayectoria
import { Trajectory } from '../agent/trajectoryRecorder';

// Define la interfaz de un escenario del dataset dorado
interface GoldenTrajectory {
  // ID único del escenario
  id: string;
  // Pregunta del usuario
  question: string;
  // Trayectoria esperada
  expected_trajectory: {
    // Lista de herramientas esperadas
    tools: string[];
    // Mínimo número de pasos
    min_steps: number;
    // Máximo número de pasos
    max_steps: number;
    // Argumentos esperados por herramienta
    expected_arguments: Record<string, any>;
  };
  // Descripción del escenario
  description: string;
}

// Define la interfaz de un resultado de evaluación
interface TrajectoryEvalResult {
  // ID del escenario
  id: string;
  // Pregunta
  question: string;
  // ¿Usó las herramientas correctas?
  correct_tools: boolean;
  // ¿Está dentro del presupuesto de pasos?
  within_step_budget: boolean;
  // ¿Los argumentos son razonables?
  reasonable_arguments: boolean;
  // Puntaje total (0 a 1)
  score: number;
  // Razón del fallo (si aplica)
  reason?: string;
}

// Función que evalúa una trayectoria contra lo esperado
export function evaluateTrajectory(
  // Trayectoria real del agente
  trajectory: Trajectory,
  // Escenario del dataset dorado
  golden: GoldenTrajectory
): TrajectoryEvalResult {
  // Extrae las herramientas usadas en la trayectoria real
  const usedTools = [...new Set(trajectory.steps.map(s => s.toolName))];
  // Extrae las herramientas esperadas
  const expectedTools = golden.expected_trajectory.tools;
  // Verifica si todas las herramientas esperadas fueron usadas
  const correct_tools = expectedTools.every(t => usedTools.includes(t));
  // Verifica si el número de pasos está dentro del presupuesto
  const within_step_budget = 
    trajectory.totalSteps >= golden.expected_trajectory.min_steps &&
    trajectory.totalSteps <= golden.expected_trajectory.max_steps;
  // Verifica si los argumentos son razonables (simplificado: verifica que no estén vacíos)
  const reasonable_arguments = trajectory.steps.every(s => 
    Object.keys(s.arguments).length > 0
  );
  // Calcula el puntaje total (promedio de las 3 verificaciones)
  const score = (
    (correct_tools ? 1 : 0) +
    (within_step_budget ? 1 : 0) +
    (reasonable_arguments ? 1 : 0)
  ) / 3;
  // Construye la razón del fallo (si aplica)
  const reason = !correct_tools 
    ? `Herramientas incorrectas: usó ${usedTools.join(', ')}, esperaba ${expectedTools.join(', ')}`
    : !within_step_budget
    ? `Fuera de presupuesto: ${trajectory.totalSteps} pasos, esperaba ${golden.expected_trajectory.min_steps}-${golden.expected_trajectory.max_steps}`
    : !reasonable_arguments
    ? 'Argumentos vacíos o incompletos'
    : undefined;
  // Devuelve el resultado
  return {
    id: golden.id,
    question: trajectory.question,
    correct_tools,
    within_step_budget,
    reasonable_arguments,
    score,
    reason,
  };
}
