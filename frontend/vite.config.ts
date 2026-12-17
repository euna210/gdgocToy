import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Spring Boot 백엔드 (포트는 백엔드와 맞추기)
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
});
