import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API gateway runs on :3000; the browser talks to /api on the same origin.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
