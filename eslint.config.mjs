import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Feature list read from disk: a hardcoded list stops guarding when a feature is added.
// Missing features dir = broken path, so throw instead of silently linting nothing.
const FEATURES_DIR = fileURLToPath(new URL('./apps/web/src/features', import.meta.url));
if (!existsSync(FEATURES_DIR)) throw new Error(`${FEATURES_DIR} missing: layering rules would silently pass.`);
const FEATURES = readdirSync(FEATURES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const NO_APP = { group: ['@/app', '@/app/**'], message: 'Imports stay unidirectional: never import app/.' };
// Only api layers touch Supabase. Components get domain types via api hooks.
const NO_SUPABASE = {
  group: ['@supabase/*', '@/lib/supabase', '@/lib/supabase/**'],
  message: 'Only features/*/api, src/api and src/lib touch Supabase.',
};

export default defineConfig([
  globalIgnores([
    '**/dist/**',
    '**/node_modules/**',
    'supabase/functions/**', // Deno runtime
    '**/public/**',
    '**/playwright-report/**',
    '**/test-results/**',
    '**/database.types.ts', // generated
    '**/*.d.ts',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { globals: { ...globals.node } } },
  ...FEATURES.map((name) => ({
    files: [`apps/web/src/features/${name}/**/*.{ts,tsx}`],
    ignores: [`apps/web/src/features/${name}/api/**`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/features/*', '@/features/*/**', `!@/features/${name}`, `!@/features/${name}/**`], message: 'Features never import other features: compose in app/.' },
          NO_APP,
          NO_SUPABASE,
        ],
      }],
    },
  })),
  ...FEATURES.map((name) => ({
    files: [`apps/web/src/features/${name}/api/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/features/*', '@/features/*/**', `!@/features/${name}`, `!@/features/${name}/**`], message: 'Features never import other features: compose in app/.' },
          NO_APP,
        ],
      }],
    },
  })),
  {
    files: ['apps/web/src/{components,layouts,types,test-utils}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/features', '@/features/**'], message: 'Shared modules never depend on a feature.' },
          NO_APP,
          NO_SUPABASE,
        ],
      }],
    },
  },
  {
    files: ['apps/web/src/{api,lib}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/features', '@/features/**'], message: 'Shared modules never depend on a feature.' },
          NO_APP,
        ],
      }],
    },
  },
]);
