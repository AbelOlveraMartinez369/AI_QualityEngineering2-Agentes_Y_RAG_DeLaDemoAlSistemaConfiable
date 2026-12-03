// Importa los tipos del agente
import { ChatMessage, ToolCall, Tool } from '../../../src/agent/types';

// Define la interfaz de una respuesta simulada
export interface MockResponse {
  // Contenido de la respuesta (puede estar vacío)
  content: string | null;
  // Lista de llamadas a herramientas (puede estar vacía)
  tool_calls: ToolCall[];
}

// Define la interfaz del LLM simulado
export class LLMMock {
  // Lista de respuestas predefinidas (en orden)
  private responses: MockResponse[];
  // Índice de la respuesta actual
  private currentIndex: number;

  // Constructor que recibe la lista de respuestas
  constructor(responses: MockResponse[]) {
    // Guarda las respuestas
    this.responses = responses;
    // Inicializa el índice en 0
    this.currentIndex = 0;
  }

  // Método que simula una llamada al modelo
  async call(messages: ChatMessage[], tools: Tool[]): Promise<MockResponse> {
    // Obtiene la respuesta actual
    const response = this.responses[this.currentIndex];
    // Incrementa el índice para la próxima llamada
    this.currentIndex++;
    // Devuelve la respuesta
    return response;
  }

  // Método que verifica si se consumieron todas las respuestas
  isExhausted(): boolean {
    return this.currentIndex >= this.responses.length;
  }

  // Método que devuelve el número de llamadas realizadas
  getCallCount(): number {
    return this.currentIndex;
  }
}

// Función helper para crear una respuesta con tool call
export function createToolCallResponse(
  // Nombre de la herramienta
  toolName: string,
  // Argumentos de la herramienta
  args: Record<string, any>,
  // ID de la llamada (opcional, se genera automáticamente)
  id?: string
): MockResponse {
  return {
    content: null,
    tool_calls: [
      {
        id: id || `call_${Date.now()}`,
        type: 'function',
        function: {
          name: toolName,
          arguments: JSON.stringify(args),
        },
      },
    ],
  };
}

// Función helper para crear una respuesta final
export function createFinalResponse(content: string): MockResponse {
  return {
    content,
    tool_calls: [],
  };
}
