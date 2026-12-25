import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function configureCookieProxy(proxy) {
  proxy.on('proxyRes', (proxyRes) => {
    const setCookie = proxyRes.headers['set-cookie'];
    if (Array.isArray(setCookie)) {
      proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
        cookie
          .replace(/;\s*Secure/gi, '')
          .replace(/;\s*Partitioned/gi, '')
          .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
      );
    }
  });
}

const DEV_PROXY_TARGET = process.env.VITE_DEV_API_PROXY || 'https://lch-backend.onrender.com';

const apiProxyConfig = {
  target: DEV_PROXY_TARGET,
  changeOrigin: true,
  secure: true,
  cookieDomainRewrite: '',
  configure: configureCookieProxy,
};

const healthProxyConfig = {
  target: DEV_PROXY_TARGET,
  changeOrigin: true,
  secure: true,
};

export default defineConfig({
  plugins: [react()],
  esbuild: {
    drop: ['console', 'debugger'],
    legalComments: 'none',
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-icons': ['lucide-react'],
          'vendor-http': ['axios'],
        },
      },
    },
  },
  server: {
    host: 'localhost',
    port: 5173,
    cors: false,
    proxy: {
      '/api': apiProxyConfig,
      '/health': healthProxyConfig,
    },
  },
  preview: {
    host: 'localhost',
    port: 4173,
    proxy: {
      '/api': apiProxyConfig,
      '/health': healthProxyConfig,
    },
  },
});
