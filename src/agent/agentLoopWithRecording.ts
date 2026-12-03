// Importa el SDK de OpenAI (compatible con DeepSeek)
import OpenAI from 'openai';
// Importa los tipos del agente
import { ChatMessage, ToolCall, ToolResult, AgentResponse, Tool } from './types';
// Importa las herramientas y sus funciones
import { TOOLS, TOOL_FUNCTIONS } from './tools';
// Carga la API key de DeepSeek
import '../utils/env';
// Importa el grabador de trayectorias
import { TrajectoryRecorder, Trajectory, TrajectoryStep } from './trajectoryRecorder';

// Cliente de DeepSeek (usa el SDK de OpenAI con la URL de DeepSeek)
const deepseek = new OpenAI({
  // URL base de la API de DeepSeek
  baseURL: 'https://api.deepseek.com',
  // API key cargada por env.ts
  apiKey: process.env.DEEPSEEK_API_KEY,
});

// Modelo de chat de DeepSeek (deepseek-chat soporta tool calling)
const MODEL = 'deepseek-chat';

// Configuración del agente
const AGENT_CONFIG = {
  // Máximo número de pasos (llamadas a herramientas)
  maxSteps: 5,
  // Timeout en milisegundos (30 segundos)
  timeoutMs: 30000,
  // Temperatura del modelo (baja para respuestas estables)
  temperature: 0.2,
};

// Instrucción de sistema del agente
const SYSTEM_PROMPT = `Eres el QA Copilot de PetClinic, un asistente experto en aseguramiento de calidad para el sistema PetClinic.

Tienes acceso a las siguientes herramientas:
- search_kb: Busca información en la base de conocimiento de PetClinic
- get_test_run_status: Lee el estado de una corrida de pruebas
- create_bug_ticket: Crea un ticket de bug (siempre pide confirmación al usuario antes de crearlo)

Instrucciones:
1. Usa las herramientas cuando necesites información que no tienes
2. Siempre cita las fuentes cuando uses información de la KB
3. Si no sabes la respuesta, di "No tengo suficiente información"
4. Para crear un ticket de bug, SIEMPRE pide confirmación al usuario primero
5. Responde en español`;

// Función que llama a DeepSeek con tool calling
async function callDeepSeek(
  // Lista de mensajes del chat
  messages: ChatMessage[],
  // Lista de herramientas disponibles
  tools: Tool[]
): Promise<{
  // Contenido de la respuesta (puede estar vacío si hay tool_calls)
  content: string | null;
  // Lista de llamadas a herramientas (puede estar vacía)
  tool_calls: ToolCall[];
}> {
  // Llama a DeepSeek usando el SDK de OpenAI
  // Usamos 'as any' porque nuestros tipos son más flexibles que los del SDK
  const completion = await deepseek.chat.completions.create({
    // Modelo a usar
    model: MODEL,
    // Mensajes: instrucción de sistema + historial del chat
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages,
    ] as any,
    // Herramientas disponibles
    tools: tools as any,
    // Temperatura baja para respuestas estables
    temperature: AGENT_CONFIG.temperature,
  });
  // Extrae el mensaje de la respuesta
  const message = completion.choices[0].message;
  // Devuelve el contenido y las llamadas a herramientas
  return {
    content: message.content ?? null,
    tool_calls: (message.tool_calls ?? []) as ToolCall[],
  };
}

// Función que ejecuta una llamada a herramienta y mide el tiempo
async function executeToolCallWithTiming(toolCall: ToolCall): Promise<{
  // Resultado de la herramienta
  result: ToolResult;
  // Tiempo que tardó en milisegundos
  durationMs: number;
}> {
  // Marca el tiempo de inicio
  const startTime = Date.now();
  // Extrae el nombre de la función
  const functionName = toolCall.function.name;
  // Extrae los argumentos (parsea el JSON string)
  const args = JSON.parse(toolCall.function.arguments);
  // Busca la función en el mapa de herramientas
  const toolFunction = TOOL_FUNCTIONS[functionName];
  // Si no existe la función, devuelve un error
  if (!toolFunction) {
    // Calcula la duración
    const durationMs = Date.now() - startTime;
    // Devuelve el resultado de error
    return {
      result: {
        tool_call_id: toolCall.id,
        name: functionName,
        content: `Error: Herramienta "${functionName}" no existe.`,
      },
      durationMs,
    };
  }
  try {
    // Ejecuta la función con los argumentos
    const result = await toolFunction(...Object.values(args));
    // Calcula la duración
    const durationMs = Date.now() - startTime;
    // Devuelve el resultado
    return {
      result: {
        tool_call_id: toolCall.id,
        name: functionName,
        content: typeof result === 'string' ? result : JSON.stringify(result),
      },
      durationMs,
    };
  } catch (error) {
    // Calcula la duración
    const durationMs = Date.now() - startTime;
    // Si hay un error, lo captura y lo devuelve como resultado
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    return {
      result: {
        tool_call_id: toolCall.id,
        name: functionName,
        content: `Error al ejecutar ${functionName}: ${errorMessage}`,
      },
      durationMs,
    };
  }
}

// Función principal del agente con grabación de trayectoria
export async function runAgentWithRecording(
  // Pregunta del usuario
  userQuestion: string,
  // Grabador de trayectorias
  recorder: TrajectoryRecorder
): Promise<AgentResponse> {
  // Lista de mensajes del chat (empieza con la pregunta del usuario)
  const messages: ChatMessage[] = [
    { role: 'user', content: userQuestion },
  ];
  // Lista de herramientas ejecutadas
  const executedTools: Array<{
    name: string;
    arguments: any;
    result: string;
  }> = [];
  // Lista de pasos de la trayectoria
  const trajectorySteps: TrajectoryStep[] = [];
  // Contador de pasos
  let steps = 0;
  // Marca el tiempo de inicio para el timeout
  const startTime = Date.now();
  // Marca el timestamp de inicio de la trayectoria
  const startedAt = new Date().toISOString();
  // Bucle principal del agente
  while (steps < AGENT_CONFIG.maxSteps) {
    // Verifica el timeout
    if (Date.now() - startTime > AGENT_CONFIG.timeoutMs) {
      // Si se acabó el tiempo, devuelve una respuesta de timeout
      return {
        answer: 'El agente tardó demasiado en responder. Por favor, intenta de nuevo con una pregunta más simple.',
        toolCalls: executedTools,
        steps,
      };
    }
    // Llama a DeepSeek con los mensajes y herramientas actuales
    const { content, tool_calls } = await callDeepSeek(messages, TOOLS);
    // Si el modelo no llamó herramientas, devuelve la respuesta final
    if (tool_calls.length === 0) {
      // Marca el timestamp de fin
      const finishedAt = new Date().toISOString();
      // Calcula la duración total
      const totalDurationMs = Date.now() - startTime;
      // Construye la trayectoria completa
      const trajectory: Trajectory = {
        id: `traj-${Date.now()}`,
        question: userQuestion,
        finalAnswer: content ?? 'Sin respuesta',
        steps: trajectorySteps,
        totalSteps: steps,
        totalDurationMs,
        startedAt,
        finishedAt,
      };
      // Graba la trayectoria
      recorder.recordTrajectory(trajectory);
      // Devuelve la respuesta final
      return {
        answer: content ?? 'Sin respuesta',
        toolCalls: executedTools,
        steps,
      };
    }
    // Agrega el mensaje del asistente con las llamadas a herramientas
    messages.push({
      role: 'assistant',
      content: content ?? '',
      tool_calls: tool_calls,
    } as any);
    // Ejecuta cada llamada a herramienta
    for (const toolCall of tool_calls) {
      // Ejecuta la herramienta y mide el tiempo
      const { result, durationMs } = await executeToolCallWithTiming(toolCall);
      // Agrega el resultado a la lista de herramientas ejecutadas
      executedTools.push({
        name: result.name,
        arguments: JSON.parse(toolCall.function.arguments),
        result: result.content,
      });
      // Agrega el paso a la trayectoria
      trajectorySteps.push({
        stepNumber: steps + 1,
        toolName: result.name,
        arguments: JSON.parse(toolCall.function.arguments),
        result: result.content.slice(0, 200), // Trunca a 200 caracteres
        durationMs,
        timestamp: new Date().toISOString(),
      });
      // Agrega el resultado al chat como mensaje de tipo 'tool'
      messages.push({
        role: 'tool',
        content: result.content,
        tool_call_id: result.tool_call_id,
        name: result.name,
      });
    }
    // Incrementa el contador de pasos
    steps++;
  }
  // Si se alcanzó el máximo de pasos, devuelve una respuesta de límite
  return {
    answer: 'El agente alcanzó el límite de pasos. Por favor, reformula tu pregunta.',
    toolCalls: executedTools,
    steps,
  };
}
