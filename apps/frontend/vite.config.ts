import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-mock-worker',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use('/mockServiceWorker.js', (_req, res) => {
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-store');
          res.end(readFileSync(createRequire(import.meta.url).resolve('msw/mockServiceWorker.js')));
        });
      },
    },
    tailwindcss(),
    {
      name: 'inter-license',
      generateBundle() {
        const resolve = createRequire(import.meta.url).resolve;
        this.emitFile({
          type: 'asset',
          fileName: 'Inter-LICENSE.txt',
          source: readFileSync(
            new URL('./LICENSE', pathToFileURL(resolve('@fontsource-variable/inter/index.css'))),
          ),
        });
      },
    },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts'],
      reporter: ['text', 'html'],
    },
  },
});
