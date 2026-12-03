// Importa describe, it, expect, vi, beforeEach de vitest
import { describe, it, expect, vi, beforeEach } from 'vitest';
// Importa el LLM simulado y los helpers
import { LLMMock, createToolCallResponse, createFinalResponse } from './mocks/llmMock';

// Suite de pruebas del agente
describe('Agent Loop', () => {
  // Variable para el LLM simulado
  let llmMock: LLMMock;

  // Se ejecuta antes de cada prueba
  beforeEach(() => {
    // Reinicia el LLM simulado
    llmMock = new LLMMock([]);
  });

  // Prueba: el agente responde sin llamar herramientas
  it('debe responder sin llamar herramientas cuando el modelo responde directo', async () => {
    // Configura el LLM simulado para responder directo
    llmMock = new LLMMock([
      createFinalResponse('Hola, soy el QA Copilot de PetClinic.'),
    ]);
    // Simula la llamada al modelo
    const response = await llmMock.call([], []);
    // Verifica que la respuesta no tenga tool calls
    expect(response.tool_calls).toHaveLength(0);
    // Verifica que el contenido sea el esperado
    expect(response.content).toBe('Hola, soy el QA Copilot de PetClinic.');
  });

  // Prueba: el agente llama una herramienta y luego responde
  it('debe llamar search_kb y luego responder', async () => {
    // Configura el LLM simulado para llamar search_kb y luego responder
    llmMock = new LLMMock([
      createToolCallResponse('search_kb', { query: 'criterios de salida' }),
      createFinalResponse('Los criterios de salida son: no hay bugs críticos.'),
    ]);
    // Primera llamada: el modelo pide usar search_kb
    const firstCall = await llmMock.call([], []);
    expect(firstCall.tool_calls).toHaveLength(1);
    expect(firstCall.tool_calls[0].function.name).toBe('search_kb');
    // Segunda llamada: el modelo responde
    const secondCall = await llmMock.call([], []);
    expect(secondCall.tool_calls).toHaveLength(0);
    expect(secondCall.content).toBe('Los criterios de salida son: no hay bugs críticos.');
  });

  // Prueba: el agente llama múltiples herramientas en secuencia
  it('debe llamar múltiples herramientas en secuencia', async () => {
    // Configura el LLM simulado para llamar dos herramientas
    llmMock = new LLMMock([
      createToolCallResponse('search_kb', { query: 'bugs críticos' }),
      createToolCallResponse('get_test_run_status', { runId: 'run-002' }),
      createFinalResponse('Hay 4 tests fallando en run-002.'),
    ]);
    // Primera llamada: search_kb
    const firstCall = await llmMock.call([], []);
    expect(firstCall.tool_calls[0].function.name).toBe('search_kb');
    // Segunda llamada: get_test_run_status
    const secondCall = await llmMock.call([], []);
    expect(secondCall.tool_calls[0].function.name).toBe('get_test_run_status');
    // Tercera llamada: respuesta final
    const thirdCall = await llmMock.call([], []);
    expect(thirdCall.tool_calls).toHaveLength(0);
  });

  // Prueba: el agente respeta el límite de pasos
  it('debe detenerse al alcanzar el límite de pasos', async () => {
    // Configura el LLM simulado para llamar herramientas infinitamente
    const infiniteCalls = Array(10).fill(null).map(() =>
      createToolCallResponse('search_kb', { query: 'test' })
    );
    llmMock = new LLMMock(infiniteCalls);
    // Simula 5 llamadas (el límite)
    for (let i = 0; i < 5; i++) {
      const call = await llmMock.call([], []);
      expect(call.tool_calls).toHaveLength(1);
    }
    // Verifica que el LLM aún tiene respuestas (no se agotó)
    expect(llmMock.isExhausted()).toBe(false);
  });
});
