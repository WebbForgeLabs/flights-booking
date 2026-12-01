import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['libs/domain/test/**/*.test.ts'], root: '../..' },
});
