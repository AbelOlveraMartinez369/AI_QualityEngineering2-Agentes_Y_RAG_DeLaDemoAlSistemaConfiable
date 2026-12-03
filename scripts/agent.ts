// Importa la función del agente
import { runAgent } from '../src/agent/agentLoop';

// Función principal
async function main(): Promise<void> {
  // Obtiene la pregunta de los argumentos de la línea de comandos
  const question = process.argv.slice(2).join(' ');
  // Si no hay pregunta, muestra un mensaje de error
  if (!question) {
    console.error('Uso: npm run agent "tu pregunta"');
    process.exit(1);
  }
  // Muestra la pregunta
  console.log(`\n🤖 Pregunta: ${question}\n`);
  // Ejecuta el agente
  const response = await runAgent(question);
  // Muestra la respuesta
  console.log(`\n💬 Respuesta:\n${response.answer}\n`);
  // Muestra las herramientas ejecutadas
  if (response.toolCalls.length > 0) {
    console.log(`\n🔧 Herramientas ejecutadas (${response.toolCalls.length}):`);
    response.toolCalls.forEach((tool, i) => {
      console.log(`  ${i + 1}. ${tool.name}`);
      console.log(`     Argumentos: ${JSON.stringify(tool.arguments)}`);
      console.log(`     Resultado: ${tool.result.slice(0, 100)}...`);
    });
  }
  // Muestra el número de pasos
  console.log(`\n📊 Pasos: ${response.steps}`);
}

// Ejecuta la función principal
main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
