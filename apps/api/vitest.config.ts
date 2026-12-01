import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root,
  resolve: {
    alias: {
      '@zephyr/domain': `${root}/libs/domain/src/index.ts`,
      '@zephyr/api-contracts': `${root}/libs/api-contracts/src/index.ts`,
      '@zephyr/db': `${root}/libs/db/src/index.ts`,
      '@zephyr/payments': `${root}/libs/payments/src/index.ts`,
    },
  },
  test: {
    include: ['apps/api/test/**/*.test.ts', 'libs/db/test/**/*.test.ts', 'libs/payments/test/**/*.test.ts'],
    exclude: ['**/*-pg-real.test.ts'],
  },
});
