import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './packages/video-player/e2e',
  use: { baseURL: 'http://127.0.0.1:55391', headless: true },
  webServer: {
    reuseExistingServer: true,
    command: 'node node_modules/vite/bin/vite.js packages/video-player --config subtitleVite.config.ts --host 127.0.0.1 --port 55391 --strictPort',
    url: 'http://127.0.0.1:55391/e2e/fixture-full.html',
  },
});
