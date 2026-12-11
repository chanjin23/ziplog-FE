import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// npm run dev      → /api 를 VITE_API_PROXY_TARGET (기본 http://localhost:8080) 로 프록시
// npm run dev:mock → --mode mock. MSW 가 /api 를 가로챈다 (src/main.tsx, TRD FE11)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
    test: {
      include: ['src/**/*.test.ts'],
    },
  };
});
