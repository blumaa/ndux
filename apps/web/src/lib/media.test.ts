import { mediaSrcSet, mediaUrl, thumbPath } from './media';

const BASE = 'https://test.example.invalid/storage/v1/object/public/media/';

describe('media', () => {
  it('builds public URL', () => expect(mediaUrl('site/a.jpg')).toBe(`${BASE}site/a.jpg`));
  it('empty path gives empty url', () => expect(mediaUrl('')).toBe(''));
  it('root-relative passes through', () => expect(mediaUrl('/logo-640.jpg')).toBe('/logo-640.jpg'));
  it('thumb path inserts -640 before extension', () => expect(thumbPath('site/a.b.jpeg')).toBe('site/a.b-640.jpeg'));
  it('srcset lists thumb and full', () =>
    expect(mediaSrcSet('site/a.jpg')).toBe(`${BASE}site/a-640.jpg 640w, ${BASE}site/a.jpg 2048w`));
  it('no srcset for root-relative', () => expect(mediaSrcSet('/x.jpg')).toBe(''));
});
