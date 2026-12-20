import { parseEnv } from './env';

const valid = {
  VITE_SUPABASE_URL: 'https://abc.supabase.co/',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  VITE_SITE_URL: 'https://wildcrocus-hbt.com/',
};

describe('parseEnv', () => {
  it('accepts valid env and trims trailing slashes', () => {
    const env = parseEnv(valid);
    expect(env.supabaseUrl).toBe('https://abc.supabase.co');
    expect(env.siteUrl).toBe('https://wildcrocus-hbt.com');
    expect(env.demo).toBe(false);
    expect(env.turnstileSiteKey).toBeUndefined();
  });

  it('treats an empty optional value as unset (Vite passes `KEY=` lines as "")', () => {
    expect(parseEnv({ ...valid, VITE_TURNSTILE_SITE_KEY: '' }).turnstileSiteKey).toBeUndefined();
    expect(parseEnv({ ...valid, VITE_DEMO: '' }).demo).toBe(false);
  });

  it('flags demo mode', () => {
    expect(parseEnv({ ...valid, VITE_DEMO: '1' }).demo).toBe(true);
  });

  it('names every missing key', () => {
    expect(() => parseEnv({})).toThrow(/VITE_SUPABASE_URL.*VITE_SUPABASE_PUBLISHABLE_KEY.*VITE_SITE_URL/s);
  });

  it('rejects a non-url', () => {
    expect(() => parseEnv({ ...valid, VITE_SITE_URL: 'nope' })).toThrow(/VITE_SITE_URL/);
  });
});
