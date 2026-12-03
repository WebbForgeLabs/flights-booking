import { defineConfig, devices } from '@playwright/test';

const webOrigin = 'http://localhost:3021';
const apiOrigin = 'http://localhost:3022';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webOrigin,
    headless: true,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      // why: CI has no .env (gitignored); MemoryStore works without DATABASE_URL.
      command: 'npx tsx --tsconfig tsconfig.base.json apps/api/src/main.ts',
      url: `${apiOrigin}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        API_PORT: '3022',
      },
    },
    {
      command: 'npm run web:dev',
      url: webOrigin,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        PORT: '3021',
        // why: wrangler.jsonc vars set production SERVER_API_URL; override for local API.
        FZ_SERVER_API_URL_OVERRIDE: apiOrigin,
        SERVER_API_URL: apiOrigin,
      },
    },
  ],
});
