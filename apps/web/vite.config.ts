import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { seoFiles } from './build/seoFiles.ts';

// `@` alias spelled in three places: here, tsconfig.json, vitest.config.mts.
// ESLint layering rules match on it, so relative imports across layers are banned.
export default defineConfig(({ mode }) => ({
  plugins: [react(), seoFiles(loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL)],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          // Anchor on node_modules/<pkg>/: a bare `/react/` also matches @scope/react (MDS, @vercel/analytics).
          if (/node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) return 'vendor-react';
          if (/[\\/]@supabase[\\/]/.test(id)) return 'vendor-supabase'; // admin only: never on public entry
          if (/node_modules[\\/](@tanstack|zod)[\\/]/.test(id)) return 'vendor-data';
          if (/node_modules[\\/](i18next|react-i18next)[\\/]/.test(id)) return 'vendor-i18n';
          return undefined;
        },
      },
    },
  },
}));
