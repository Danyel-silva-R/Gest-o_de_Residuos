import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  updateSnapshots: 'none',
  timeout: 60000,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:5191',
    locale: 'pt-BR',
    colorScheme: 'light',
  },
  webServer: [
    {
      command: 'npm run storybook -- --ci --no-open --exact-port',
      url: 'http://127.0.0.1:6006/index.json',
      timeout: 120000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5191 --strictPort',
      url: 'http://127.0.0.1:5191',
    },
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 5192 --strictPort',
      url: 'http://127.0.0.1:5192',
    },
  ],
});
