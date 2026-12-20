import { fitWithin, mediaName } from './resize';

describe('fitWithin', () => {
  it('scales long edge down, keeps ratio', () => {
    expect(fitWithin(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 4000, 640)).toEqual({ width: 480, height: 640 });
  });
  it('never upscales', () => {
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  });
});

describe('mediaName', () => {
  it('slugs the file name, keeps a short unique suffix, forces webp', () => {
    expect(mediaName('Purple Crocus (1).JPG', 'a1b2')).toBe('purple-crocus-1-a1b2.webp');
  });
});
