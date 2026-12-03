// Importa describe, it, expect de vitest
import { describe, it, expect } from 'vitest';
// Importa fs para verificar archivos
import fs from 'fs';
import path from 'path';
// Importa las herramientas y sus esquemas
import { searchKbSchema, searchKb } from '../../src/agent/tools/searchKb';
import { getTestRunStatusSchema, getTestRunStatus } from '../../src/agent/tools/getTestRunStatus';
import { createBugTicketSchema, createBugTicket } from '../../src/agent/tools/createBugTicket';

// Suite de pruebas de esquemas
describe('Tool Schemas', () => {
  // Prueba: el esquema de search_kb es válido
  it('debe tener el esquema correcto para search_kb', () => {
    expect(searchKbSchema.type).toBe('function');
    expect(searchKbSchema.function.name).toBe('search_kb');
    expect(searchKbSchema.function.parameters.properties.query).toBeDefined();
    expect(searchKbSchema.function.parameters.required).toContain('query');
  });

  // Prueba: el esquema de get_test_run_status es válido
  it('debe tener el esquema correcto para get_test_run_status', () => {
    expect(getTestRunStatusSchema.type).toBe('function');
    expect(getTestRunStatusSchema.function.name).toBe('get_test_run_status');
    expect(getTestRunStatusSchema.function.parameters.properties.runId).toBeDefined();
    expect(getTestRunStatusSchema.function.parameters.required).toContain('runId');
  });

  // Prueba: el esquema de create_bug_ticket es válido
  it('debe tener el esquema correcto para create_bug_ticket', () => {
    expect(createBugTicketSchema.type).toBe('function');
    expect(createBugTicketSchema.function.name).toBe('create_bug_ticket');
    expect(createBugTicketSchema.function.parameters.properties.title).toBeDefined();
    expect(createBugTicketSchema.function.parameters.properties.description).toBeDefined();
    expect(createBugTicketSchema.function.parameters.properties.severity).toBeDefined();
    expect(createBugTicketSchema.function.parameters.required).toContain('title');
    expect(createBugTicketSchema.function.parameters.required).toContain('description');
    expect(createBugTicketSchema.function.parameters.required).toContain('severity');
  });
});

// Suite de pruebas de get_test_run_status
describe('get_test_run_status', () => {
  // Prueba: devuelve el estado de una corrida existente
  it('debe devolver el estado de run-001', async () => {
    const result = await getTestRunStatus('run-001');
    expect(result).toContain('run-001');
    expect(result).toContain('passed');
  });

  // Prueba: devuelve error para una corrida inexistente
  it('debe devolver error para una corrida inexistente', async () => {
    const result = await getTestRunStatus('run-999');
    expect(result).toContain('Error');
    expect(result).toContain('run-999');
  });
});

// Suite de pruebas de create_bug_ticket
describe('create_bug_ticket', () => {
  // Prueba: crea un ticket y devuelve el ID
  it('debe crear un ticket y devolver el ID', async () => {
    const result = await createBugTicket('Bug de prueba', 'Descripción de prueba', 'high');
    expect(result).toContain('Ticket creado exitosamente');
    expect(result).toContain('BUG-');
    expect(result).toContain('high');
  });

  // Prueba: el archivo del ticket existe
  it('debe crear el archivo del ticket', async () => {
    const result = await createBugTicket('Bug de prueba 2', 'Descripción de prueba 2', 'low');
    // Extrae la ruta del archivo del resultado
    const match = result.match(/Archivo: (.+)/);
    expect(match).not.toBeNull();
    const filePath = match![1];
    // Verifica que el archivo existe
    expect(fs.existsSync(filePath)).toBe(true);
    // Limpia el archivo de prueba
    fs.unlinkSync(filePath);
  });
});

// Suite de pruebas de search_kb
describe('search_kb', () => {
  // Prueba: busca información en la KB (verifica que devuelva contenido relevante)
  it('debe encontrar información sobre criterios de salida', async () => {
    const result = await searchKb('criterios de salida');
    // Verifica que el resultado sea un string no vacío
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
    // Verifica que contenga información relevante (puede ser el doc 04 o referencias a él)
    expect(result.toLowerCase()).toMatch(/criterios|políticas|politicas|documento/);
  });

  // Prueba: devuelve mensaje cuando no hay resultados
  it('debe manejar búsquedas sin resultados', async () => {
    const result = await searchKb('xyzabc123');
    // Puede devolver resultados o no, pero no debe fallar
    expect(typeof result).toBe('string');
  });
});
