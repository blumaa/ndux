import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentType, planUploads, uploadRequest } from './media-upload.mjs';

describe('contentType', () => {
  it.each([
    ['a.jpg', 'image/jpeg'],
    ['a.JPEG', 'image/jpeg'],
    ['a.png', 'image/png'],
    ['a.webp', 'image/webp'],
    ['a.svg', 'image/svg+xml'],
  ])('%s is %s', (name, type) => expect(contentType(name)).toBe(type));

  it('refuses unknown types', () => {
    expect(() => contentType('a.txt')).toThrow(/a\.txt/);
  });
});

describe('planUploads', () => {
  it('lists files with bucket paths relative to the root, sorted', () => {
    const dir = mkdtempSync(join(tmpdir(), 'media-'));
    mkdirSync(join(dir, 'site'));
    writeFileSync(join(dir, 'site', 'logo.jpg'), 'x');
    writeFileSync(join(dir, 'site', 'about.jpeg'), 'x');
    writeFileSync(join(dir, '.DS_Store'), 'x');
    expect(planUploads(dir)).toEqual([
      { path: 'site/about.jpeg', file: join(dir, 'site', 'about.jpeg'), contentType: 'image/jpeg' },
      { path: 'site/logo.jpg', file: join(dir, 'site', 'logo.jpg'), contentType: 'image/jpeg' },
    ]);
  });
});

describe('uploadRequest', () => {
  const item = { path: 'site/logo 1.jpg', contentType: 'image/jpeg' };
  const common = { 'content-type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' };

  it('builds the Storage upsert URL', () => {
    expect(uploadRequest('https://ref.supabase.co/', 'sb_secret_x', item).url).toBe(
      'https://ref.supabase.co/storage/v1/object/media/site/logo%201.jpg',
    );
  });

  // Supabase docs: new keys are not JWTs; Bearer sb_secret_ is rejected. apikey only, gateway builds Authorization.
  it('sends a new secret key on apikey only', () => {
    expect(uploadRequest('https://ref.supabase.co', 'sb_secret_x', item).headers).toEqual({ apikey: 'sb_secret_x', ...common });
  });

  it('sends a legacy service_role JWT on apikey + Bearer', () => {
    expect(uploadRequest('https://ref.supabase.co', 'eyJ.legacy', item).headers).toEqual({
      apikey: 'eyJ.legacy',
      Authorization: 'Bearer eyJ.legacy',
      ...common,
    });
  });
});
