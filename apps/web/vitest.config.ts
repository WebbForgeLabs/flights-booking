import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root,
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': `${root}/apps/web`,
      '@zephyr/domain': `${root}/libs/domain/src/index.ts`,
      '@zephyr/api-contracts': `${root}/libs/api-contracts/src/index.ts`,
    },
  },
  test: { include: ['apps/web/**/*.test.{ts,tsx}'], environment: 'node' },
});
