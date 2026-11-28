// Importa fs para leer archivos del disco
import fs from 'fs';
// Importa path para construir rutas
import path from 'path';

// Define la interfaz de un chunk
export interface Chunk {
  // ID único del chunk
  id: string;
  // Contenido del chunk (texto)
  content: string;
  // Nombre del documento original
  source: string;
  // Número de chunk dentro del documento
  chunkIndex: number;
}

// Función que divide un texto en chunks de tamaño controlado
export function splitIntoChunks(
  // Texto a dividir
  text: string,
  // Tamaño máximo de cada chunk (500 caracteres por defecto)
  chunkSize: number = 1000,
  // Cantidad de caracteres que se traslapan entre chunks
  overlap: number = 100
): string[] {
  // Array donde se guardan los chunks
  const chunks: string[] = [];
  
  // Posición actual en el texto
  let start = 0;
  
  // Mientras haya texto por procesar
  while (start < text.length) {
    // Calcula el final del chunk
    const end = Math.min(start + chunkSize, text.length);
    
    // Extrae el chunk y lo agrega al array
    chunks.push(text.slice(start, end).trim());
    
    // Avanza la posición (chunkSize - overlap para traslapar)
    start += chunkSize - overlap;
  }
  
  // Devuelve los chunks
  return chunks;
}

// Función que lee todos los documentos de la KB y los divide en chunks
export function loadAndChunkKB(kbDir: string): Chunk[] {
  // Lee todos los archivos .md de la carpeta kb/
  const files = fs.readdirSync(kbDir).filter(f => f.endsWith('.md'));
  
  // Array donde se guardan todos los chunks
  const allChunks: Chunk[] = [];
  
  // Procesa cada archivo
  for (const file of files) {
    // Lee el contenido del archivo
    const content = fs.readFileSync(path.join(kbDir, file), 'utf-8');
    
    // Divide el contenido en chunks
    const chunks = splitIntoChunks(content);
    
    // Agrega cada chunk al array global
    chunks.forEach((chunk, index) => {
      allChunks.push({
        id: `${file}-chunk-${index}`,
        content: chunk,
        source: file,
        chunkIndex: index,
      });
    });
  }
  
  // Devuelve todos los chunks
  return allChunks;
}
