// Define la interfaz de un mensaje del chat
// Usamos 'any' para el role porque el SDK de OpenAI tiene tipos muy estrictos
export interface ChatMessage {
  // Rol del mensaje: 'user', 'assistant' o 'tool'
  role: 'user' | 'assistant' | 'tool';
  // Contenido del mensaje (texto)
  content: string;
  // ID de la llamada a herramienta (solo para mensajes de tipo 'tool')
  tool_call_id?: string;
  // Nombre de la herramienta (solo para mensajes de tipo 'tool')
  name?: string;
  // Llamadas a herramientas (solo para mensajes de tipo 'assistant')
  tool_calls?: any[];
}

// Define la interfaz de una llamada a herramienta
export interface ToolCall {
  // ID único de la llamada
  id: string;
  // Tipo de llamada (siempre 'function')
  type: 'function';
  // Datos de la función a llamar
  function: {
    // Nombre de la función
    name: string;
    // Argumentos en formato JSON string
    arguments: string;
  };
}

// Define la interfaz de una herramienta
// Usamos 'any' para parameters porque el SDK de OpenAI tiene tipos muy estrictos
export interface Tool {
  // Tipo de herramienta (siempre 'function')
  type: 'function';
  // Datos de la función
  function: {
    // Nombre de la función
    name: string;
    // Descripción de lo que hace la función
    description: string;
    // Esquema de los parámetros en JSON Schema
    parameters: any;
  };
}

// Define la interfaz de un resultado de herramienta
export interface ToolResult {
  // ID de la llamada a herramienta
  tool_call_id: string;
  // Nombre de la herramienta
  name: string;
  // Resultado de la herramienta (texto)
  content: string;
}

// Define la interfaz de la respuesta del agente
export interface AgentResponse {
  // Respuesta final del agente
  answer: string;
  // Lista de herramientas que se ejecutaron
  toolCalls: Array<{
    // Nombre de la herramienta
    name: string;
    // Argumentos que se pasaron
    arguments: any;
    // Resultado que devolvió
    result: string;
  }>;
  // Número de pasos que tomó el agente
  steps: number;
}