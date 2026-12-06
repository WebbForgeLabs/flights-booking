import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

const sizeCaps = (maxLines, maxFn) => ({
  'max-lines': ['error', { max: maxLines, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': ['error', { max: maxFn, skipBlankLines: true, skipComments: true }],
});

const banImports = (group, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
});

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.nx/**',
      '**/.next/**',
      '**/.wrangler/**',
      '**/.vinext/**',
      '**/.zephyr/**',
      'coverage/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mjs}'],
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: false,
          allow: [],
          depConstraints: [
            { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'scope:api', onlyDependOnLibsWithTags: ['scope:api', 'scope:shared'] },
            { sourceTag: 'scope:web', onlyDependOnLibsWithTags: ['scope:shared'] },
            { sourceTag: 'type:domain', onlyDependOnLibsWithTags: [] },
            { sourceTag: 'type:contract', onlyDependOnLibsWithTags: ['scope:shared'] },
          ],
        },
      ],
      ...sizeCaps(320, 160),
    },
  },
  {
    files: ['libs/domain/src/**/*.ts'],
    rules: {
      // invariant: domain is pure — relative ./ modules only, never packages.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./)',
              message: 'libs/domain must not import packages or other libs.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['libs/api-contracts/src/**/*.ts'],
    rules: banImports(
      ['pg', 'fastify', 'next', 'react', 'node:*', '@fastify/*', '@zephyr/db', '@zephyr/payments'],
      'libs/api-contracts may import only zod and domain.',
    ),
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: banImports(
      ['pg', 'fastify', '@fastify/*', '@zephyr/db', '@zephyr/payments'],
      'apps/web must not import backend or infra.',
    ),
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: sizeCaps(320, 280),
  },
  {
    files: ['libs/db/src/*-store.ts'],
    rules: { 'max-lines': ['error', { max: 560, skipBlankLines: true, skipComments: true }] },
  },
  {
    files: ['**/test/**/*.ts', '**/*.test.ts', '**/*.test.tsx'],
    rules: sizeCaps(320, 280),
  },
  {
    files: ['apps/api/src/app.ts'],
    rules: { 'max-lines': ['error', { max: 120, skipBlankLines: true, skipComments: true }] },
  },
);
