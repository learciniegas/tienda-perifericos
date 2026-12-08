import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Configuración de Vite: activa la transformación de JSX y divide dependencias grandes
 * en fragmentos de salida separados para Supabase y React durante el build.
 */
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@supabase')) return 'supabase'
            if (id.includes('react')) return 'vendor'
          }
        }
      }
    }
  }
})
