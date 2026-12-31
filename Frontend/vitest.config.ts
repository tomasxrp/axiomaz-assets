import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/pruebas/configuracion.ts'],
    exclude: ['pruebas-e2e/**', 'node_modules/**'],
  },
})
