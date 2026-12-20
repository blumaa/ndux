import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// Unresolvable host: a test that forgets to mock Supabase fails as network error, never hits a real project.
process.env.VITE_SUPABASE_URL ??= 'https://test.example.invalid';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??= 'sb_publishable_test-only';
process.env.VITE_SITE_URL ??= 'https://wildcrocus.test';
