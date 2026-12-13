import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The proxy only exists in development (npm run dev). The browser asks Vite for /api/...
// and Vite forwards the request to the API. In production nginx does the same job.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
