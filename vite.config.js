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

const apiProxyConfig = {
  target: 'https://lch-backend.onrender.com',
  changeOrigin: true,
  secure: true,
  cookieDomainRewrite: '',
  configure: configureCookieProxy,
};

const healthProxyConfig = {
  target: 'https://lch-backend.onrender.com',
  changeOrigin: true,
  secure: true,
};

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
