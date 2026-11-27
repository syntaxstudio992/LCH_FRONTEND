import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    minify: 'esbuild',
  },
  server: {
    host: 'localhost',
    port: 5173,
    cors: false,
    proxy: {
      '/api': {
        target: 'https://lch-backend.onrender.com',
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: '',
      },
      '/health': {
        target: 'https://lch-backend.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  preview: {
    host: 'localhost',
    port: 4173,
    proxy: {
      '/api': {
        target: 'https://lch-backend.onrender.com',
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: '',
      },
      '/health': {
        target: 'https://lch-backend.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
