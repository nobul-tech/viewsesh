// Throwaway spike 4647-2-drop: one Electron test, one worker.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /drop\.spec\.mjs/,
  workers: 1,
  retries: 0,
  reporter: 'list',
});
