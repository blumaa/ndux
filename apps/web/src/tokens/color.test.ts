import { describe, expect, it } from 'vitest';
import { contrast, declarations, hex, resolve } from './color';

describe('color resolver', () => {
  it('parses hex', () => {
    expect(hex('#fff')).toEqual([1, 1, 1]);
  });

  it('computes WCAG contrast', () => {
    expect(contrast(hex('#000'), hex('#fff'))).toBeCloseTo(21, 5);
    expect(contrast(hex('#777'), hex('#fff'))).toBeCloseTo(4.48, 2);
  });

  it('resolves var chains', () => {
    const vars = declarations(':root { --a: #ff0000; --b: var(--a); }');
    expect(resolve('var(--b)', vars)).toEqual([1, 0, 0]);
  });

  it('mixes in oklab: endpoints exact, 50% white/black is mid grey', () => {
    const vars = new Map<string, string>();
    expect(resolve('color-mix(in oklab, #ff0000, white 0%)', vars)[0]).toBeCloseTo(1, 4);
    const [r, g, b] = resolve('color-mix(in oklab, white, black 50%)', vars);
    expect(r).toBeCloseTo(g, 4);
    expect(g).toBeCloseTo(b, 4);
    // OKLab L=0.5 -> sRGB ~0.388 (#636363)
    expect(r).toBeCloseTo(0.388, 2);
  });

  it('composites a translucent mix over the backdrop', () => {
    const vars = new Map<string, string>();
    const [r] = resolve('color-mix(in oklab, white 50%, transparent)', vars, [0, 0, 0]);
    expect(r).toBeCloseTo(0.5, 6);
  });

  it('treats a single percentage on the first color as its share', () => {
    const vars = new Map<string, string>();
    const a = resolve('color-mix(in oklab, black 25%, white)', vars);
    const b = resolve('color-mix(in oklab, black, white 75%)', vars);
    a.forEach((c, i) => expect(c).toBeCloseTo(b[i]!, 6));
  });
});
