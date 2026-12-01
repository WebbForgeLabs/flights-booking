import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';
import vinext from 'vinext';
import { withZephyr } from 'vite-plugin-vinext-zephyr';

// why: o plugin da Zephyr espera o SSR como Worker (@cloudflare/vite-plugin), conforme ADR-0003.
const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  plugins: [
    vinext(),
    cloudflare({ viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] } }),
    withZephyr(),
  ],
  resolve: {
    alias: {
      '@zephyr/domain': `${root}/libs/domain/src/index.ts`,
      '@zephyr/api-contracts': `${root}/libs/api-contracts/src/index.ts`,
    },
  },
});
