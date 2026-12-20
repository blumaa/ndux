// vercel.json CSP whitelists index.html inline blocks by hash. Edit index.html, hash goes stale,
// prod blocks the pre-paint lang script. Test recomputes hashes and checks third-party hosts.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Hosted project ref (`supabase projects list`, name ndux). Change here + vercel.json together. */
const SUPABASE_HOST = 'grrbhmaqpkdmxifrhqcf.supabase.co';

const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
const csp = (
  JSON.parse(readFileSync(join(__dirname, '../vercel.json'), 'utf8')) as {
    headers: { headers: { key: string; value: string }[] }[];
  }
).headers
  .flatMap((entry) => entry.headers)
  .find((header) => header.key === 'Content-Security-Policy')?.value;

/** Inline blocks only; a tag with `src` loads from a URL and needs no hash. */
function inlineBlocks(tag: 'script' | 'style'): string[] {
  const pattern = new RegExp(`<${tag}(?![^>]*\\bsrc=)[^>]*>(.*?)</${tag}>`, 'gs');
  return [...html.matchAll(pattern)].map((match) => match[1] ?? '');
}

const cspHash = (body: string) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`;

function directive(name: string): string {
  const found = csp?.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `));
  return found ?? '';
}

describe('content security policy', () => {
  it('is served from vercel.json', () => {
    expect(csp).toBeDefined();
  });

  it('whitelists every inline <script> by hash', () => {
    const blocks = inlineBlocks('script');
    expect(blocks.length).toBeGreaterThan(0);
    for (const body of blocks) {
      expect(directive('script-src'), `add ${cspHash(body)} to script-src`).toContain(cspHash(body));
    }
  });

  it('has no inline <style>: Vite minifies it at build, so a source hash never matches prod', () => {
    expect(inlineBlocks('style')).toEqual([]);
    expect(directive('style-src')).not.toContain("'sha256-");
  });

  it('keeps the directives that make the hashes worth having', () => {
    expect(directive('script-src')).not.toContain("'unsafe-inline'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
  });

  it('allows Turnstile (script + frame) per Cloudflare CSP docs', () => {
    expect(directive('script-src')).toContain('https://challenges.cloudflare.com');
    expect(directive('frame-src')).toContain('https://challenges.cloudflare.com');
  });

  it('allows the OpenStreetMap embed on the contact page', () => {
    expect(directive('frame-src')).toContain('https://www.openstreetmap.org');
  });

  it('allows only this project\'s Supabase host (API, realtime, Storage images), no wildcard', () => {
    expect(directive('connect-src')).toContain(`https://${SUPABASE_HOST}`);
    expect(directive('connect-src')).toContain(`wss://${SUPABASE_HOST}`);
    expect(directive('img-src')).toContain(`https://${SUPABASE_HOST}`);
    expect(csp).not.toContain('*.supabase.co');
  });
});
