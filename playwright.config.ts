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
      command: 'npx tsx --env-file=.env --tsconfig tsconfig.base.json apps/api/src/main.ts',
      url: `${apiOrigin}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run web:dev',
      url: webOrigin,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        PORT: '3021',
        SERVER_API_URL: apiOrigin,
      },
    },
  ],
});
