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
    cloudflare({
      viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
      // why: wrangler.jsonc bakes Railway SERVER_API_URL; local/e2e must hit localhost API.
      config: (cfg) => {
        const override = process.env.FZ_SERVER_API_URL_OVERRIDE?.trim();
        if (override) {
          cfg.vars = { ...cfg.vars, SERVER_API_URL: override };
        }
        return cfg;
      },
    }),
    withZephyr(),
  ],
  resolve: {
    alias: {
      '@zephyr/domain': `${root}/libs/domain/src/index.ts`,
      '@zephyr/api-contracts': `${root}/libs/api-contracts/src/index.ts`,
    },
  },
});
