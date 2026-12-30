import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// The backend, the database and the frontend share the .env file of the repository root.
const envDir = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  const backend = `http://localhost:${loadEnv(mode, envDir, 'SERVER_').SERVER_PORT || 8080}`;

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      // The framework changes rarely, so browsers can keep it when only our own code gets a new version.
      rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom/client', 'react-router-dom'] } } },
    },
    server: {
      port: 5173,
      // Another port would break the return address of the login, so it is better to fail.
      strictPort: true,
      // The browser sees a single address, so neither CORS nor special cookies are needed.
      proxy: Object.fromEntries(['/api', '/oauth2', '/login/oauth2'].map((path) => [path, backend])),
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // The first test of a file also loads the code of the page, which takes long on a busy computer.
      testTimeout: 20_000,
      // Everything is calculated in Budapest time, even if the browser is somewhere else.
      env: { TZ: 'America/New_York' },
    },
  };
});
