// /assets/* is content-hashed: cache forever. index.html is how a client learns of a new deploy: revalidate.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Rule {
  source: string;
  headers: { key: string; value: string }[];
}

const config = JSON.parse(readFileSync(join(__dirname, '../vercel.json'), 'utf8')) as {
  headers: Rule[];
  rewrites: { source: string; destination: string }[];
};

const cacheControlFor = (source: string) =>
  config.headers.find((rule) => rule.source === source)?.headers.find((h) => h.key === 'Cache-Control')?.value;

describe('cache headers', () => {
  it('holds content-hashed assets indefinitely', () => {
    const value = cacheControlFor('/assets/(.*)');
    expect(value).toContain('immutable');
    expect(value).toContain('max-age=31536000');
  });

  it('revalidates index.html on every request', () => {
    expect(cacheControlFor('/index.html')).toContain('no-cache');
    expect(cacheControlFor('/index.html')).not.toContain('immutable');
  });
});

describe('SPA rewrite', () => {
  it('serves index.html for every client route', () => {
    expect(config.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' });
  });
});
