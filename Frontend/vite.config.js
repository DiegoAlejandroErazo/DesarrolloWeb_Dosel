import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// En desarrollo, Vite reenvía al backend las peticiones a la API y a los
// archivos subidos. Así el navegador ve un solo origen.
const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': BACKEND, '/archivos': BACKEND },
  },
  build: { chunkSizeWarningLimit: 1200 },
});
