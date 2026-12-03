// Importa defineConfig de vitest
import { defineConfig } from 'vitest/config';

// Exporta la configuración de vitest
export default defineConfig({
  // Configuración de tests
  test: {
    // Directorio de tests
    include: ['tests/**/*.test.ts'],
    // Timeout de cada prueba (5 segundos)
    testTimeout: 5000,
  },
});
