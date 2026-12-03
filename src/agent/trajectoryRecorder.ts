// Importa fs para escribir archivos del sistema
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';

// Define la interfaz de un paso de la trayectoria
export interface TrajectoryStep {
  // Número de paso (1, 2, 3, ...)
  stepNumber: number;
  // Nombre de la herramienta ejecutada
  toolName: string;
  // Argumentos que se pasaron a la herramienta
  arguments: Record<string, any>;
  // Resultado que devolvió la herramienta (truncado a 200 caracteres)
  result: string;
  // Tiempo que tardó la herramienta en milisegundos
  durationMs: number;
  // Timestamp de cuando se ejecutó
  timestamp: string;
}

// Define la interfaz de una trayectoria completa
export interface Trajectory {
  // ID único de la trayectoria
  id: string;
  // Pregunta del usuario
  question: string;
  // Respuesta final del agente
  finalAnswer: string;
  // Lista de pasos ejecutados
  steps: TrajectoryStep[];
  // Número total de pasos
  totalSteps: number;
  // Tiempo total de ejecución en milisegundos
  totalDurationMs: number;
  // Timestamp de inicio
  startedAt: string;
  // Timestamp de fin
  finishedAt: string;
}

// Clase que graba trayectorias
export class TrajectoryRecorder {
  // Carpeta donde se guardan las trayectorias
  private outputDir: string;
  // Lista de trayectorias grabadas en memoria
  private trajectories: Trajectory[] = [];

  // Constructor que recibe la carpeta de salida
  constructor(outputDir: string = 'trajectories') {
    // Guarda la carpeta de salida
    this.outputDir = outputDir;
    // Crea la carpeta si no existe
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  // Método que registra una trayectoria completa
  recordTrajectory(trajectory: Trajectory): void {
    // Agrega la trayectoria a la lista en memoria
    this.trajectories.push(trajectory);
    // Genera un nombre de archivo único basado en el timestamp
    const filename = `trajectory-${Date.now()}.json`;
    // Construye la ruta completa del archivo
    const filePath = path.join(this.outputDir, filename);
    // Escribe la trayectoria en el archivo JSON
    fs.writeFileSync(filePath, JSON.stringify(trajectory, null, 2));
  }

  // Método que devuelve todas las trayectorias grabadas
  getTrajectories(): Trajectory[] {
    // Devuelve la lista en memoria
    return this.trajectories;
  }

  // Método que carga trayectorias desde archivos JSON
  loadTrajectoriesFromDir(dir: string): Trajectory[] {
    // Lee todos los archivos .json de la carpeta
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
    // Array donde se guardan las trayectorias cargadas
    const trajectories: Trajectory[] = [];
    // Procesa cada archivo
    for (const file of files) {
      // Lee el contenido del archivo
      const content = fs.readFileSync(path.join(dir, file), 'utf-8');
      // Convierte el JSON a objeto y lo agrega al array
      trajectories.push(JSON.parse(content));
    }
    // Devuelve las trayectorias cargadas
    return trajectories;
  }
}
