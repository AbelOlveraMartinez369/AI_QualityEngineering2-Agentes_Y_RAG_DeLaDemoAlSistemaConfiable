// Importa fs para escribir archivos del sistema
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Define el esquema de la herramienta create_bug_ticket
export const createBugTicketSchema = {
  // Tipo de herramienta
  type: 'function' as const,
  // Datos de la función
  function: {
    // Nombre de la función
    name: 'create_bug_ticket',
    // Descripción de lo que hace la función
    description: 'Crea un ticket de bug en el sistema de PetClinic. Úsala cuando el usuario reporte un bug o pida crear un ticket. Los tickets se guardan en la carpeta bug-tickets/. IMPORTANTE: siempre pide confirmación al usuario antes de crear el ticket.',
    // Esquema de los parámetros en JSON Schema
    parameters: {
      // Tipo del esquema
      type: 'object',
      // Propiedades del esquema
      properties: {
        // Parámetro title: el título del ticket
        title: {
          // Tipo del parámetro
          type: 'string',
          // Descripción del parámetro
          description: 'El título del bug (corto y descriptivo)',
        },
        // Parámetro description: la descripción del ticket
        description: {
          // Tipo del parámetro
          type: 'string',
          // Descripción del parámetro
          description: 'La descripción detallada del bug',
        },
        // Parámetro severity: la severidad del bug
        severity: {
          // Tipo del parámetro
          type: 'string',
          // Descripción del parámetro
          description: 'La severidad del bug: "critical", "high", "medium" o "low"',
          // Valores permitidos
          enum: ['critical', 'high', 'medium', 'low'],
        },
      },
      // Lista de propiedades requeridas
      required: ['title', 'description', 'severity'],
    },
  },
};

// Función que ejecuta la herramienta create_bug_ticket
export async function createBugTicket(
  // Título del ticket
  title: string,
  // Descripción del ticket
  description: string,
  // Severidad del ticket
  severity: string
): Promise<string> {
  // Crea la carpeta bug-tickets/ si no existe
  const ticketsDir = path.resolve('bug-tickets');
  if (!fs.existsSync(ticketsDir)) {
    fs.mkdirSync(ticketsDir, { recursive: true });
  }
  // Genera un ID único para el ticket
  const ticketId = `BUG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  // Construye el objeto del ticket
  const ticket = {
    // ID del ticket
    id: ticketId,
    // Título del ticket
    title,
    // Descripción del ticket
    description,
    // Severidad del ticket
    severity,
    // Estado inicial del ticket
    status: 'open',
    // Fecha de creación
    createdAt: new Date().toISOString(),
  };
  // Construye la ruta al archivo del ticket
  const filePath = path.join(ticketsDir, `${ticketId}.json`);
  // Escribe el ticket en el archivo
  fs.writeFileSync(filePath, JSON.stringify(ticket, null, 2));
  // Devuelve el resultado
  return `Ticket creado exitosamente:\n- ID: ${ticketId}\n- Título: ${title}\n- Severidad: ${severity}\n- Estado: open\n- Archivo: ${filePath}`;
}
