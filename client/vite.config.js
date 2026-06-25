import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxying /api to the Express server in dev means the client never needs to
// know the API's port, and we sidestep CORS entirely during local development
// — the browser only ever talks to Vite's own origin.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
