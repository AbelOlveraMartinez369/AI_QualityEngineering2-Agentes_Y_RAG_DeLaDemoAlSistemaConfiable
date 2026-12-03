// Importa fs para leer archivos del sistema
import fs from 'fs';
import path from 'path';

// Define el esquema de la herramienta get_test_run_status
export const getTestRunStatusSchema = {
  // Tipo de herramienta
  type: 'function' as const,
  // Datos de la función
  function: {
    // Nombre de la función
    name: 'get_test_run_status',
    // Descripción de lo que hace la función
    description: 'Lee el resultado de una corrida de pruebas de PetClinic. Úsala cuando el usuario pregunte por el estado de tests, builds, o ejecuciones de CI/CD. Los archivos de estado están en la carpeta test-runs/.',
    // Esquema de los parámetros en JSON Schema
    parameters: {
      // Tipo del esquema
      type: 'object',
      // Propiedades del esquema
      properties: {
        // Parámetro runId: el identificador de la corrida
        runId: {
          // Tipo del parámetro
          type: 'string',
          // Descripción del parámetro
          description: 'El identificador de la corrida de pruebas (ej: "run-001", "ci-123")',
        },
      },
      // Lista de propiedades requeridas
      required: ['runId'],
    },
  },
};

// Función que ejecuta la herramienta get_test_run_status
export async function getTestRunStatus(runId: string): Promise<string> {
  // Construye la ruta al archivo de estado de la corrida
  const filePath = path.resolve('test-runs', `${runId}.json`);
  // Verifica si el archivo existe
  if (!fs.existsSync(filePath)) {
    // Si no existe, devuelve un mensaje de error
    return `Error: No se encontró la corrida de pruebas con ID "${runId}".`;
  }
  // Lee el contenido del archivo
  const content = fs.readFileSync(filePath, 'utf-8');
  // Devuelve el contenido formateado
  return `Estado de la corrida ${runId}:\n${content}`;
}
