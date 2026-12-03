// Importa los esquemas de las herramientas
import { searchKbSchema } from './searchKb';
import { getTestRunStatusSchema } from './getTestRunStatus';
import { createBugTicketSchema } from './createBugTicket';
// Importa las funciones de las herramientas
import { searchKb } from './searchKb';
import { getTestRunStatus } from './getTestRunStatus';
import { createBugTicket } from './createBugTicket';
// Importa los tipos del agente
import { Tool } from '../types';

// Lista de esquemas de herramientas (para enviar al modelo)
export const TOOLS: Tool[] = [
  searchKbSchema,
  getTestRunStatusSchema,
  createBugTicketSchema,
];

// Mapa de nombres de herramientas a funciones (para ejecutarlas)
export const TOOL_FUNCTIONS: Record<string, Function> = {
  search_kb: searchKb,
  get_test_run_status: getTestRunStatus,
  create_bug_ticket: createBugTicket,
};
