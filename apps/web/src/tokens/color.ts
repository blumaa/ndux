/* Resolve brand CSS custom properties to sRGB, incl. color-mix(in oklab, …), for contrast proofs.
   Test-time only. Math: CSS Color 4 (sRGB <-> OKLab, Björn Ottosson matrices). */

export type Rgb = readonly [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c: number) => Math.min(1, Math.max(0, c));

function toOklab([r, g, b]: Rgb): Rgb {
  const [lr, lg, lb] = [r, g, b].map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => clamp(toGamma(c))) as unknown as Rgb;
}

export function hex(value: string): Rgb {
  const h = value.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as unknown as Rgb;
}

/** Custom properties declared in a CSS block, last declaration wins. */
export function declarations(css: string): Map<string, string> {
  const out = new Map<string, string>();
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) out.set(m[1]!, m[2]!.trim());
  return out;
}

/** Split on top-level commas only. */
function args(inner: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  [...inner].forEach((ch, i) => {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(inner.slice(start, i).trim());
      start = i + 1;
    }
  });
  parts.push(inner.slice(start).trim());
  return parts;
}

type Rgba = readonly [number, number, number, number];

function resolveRgba(value: string, vars: Map<string, string>, depth: number): Rgba {
  if (depth > 20) throw new Error(`cycle resolving ${value}`);
  const v = value.trim();
  if (v.startsWith('#')) return [...hex(v), 1];
  if (v === 'white') return [1, 1, 1, 1];
  if (v === 'black') return [0, 0, 0, 1];
  if (v === 'transparent') return [0, 0, 0, 0];
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(v);
  if (ref) {
    const next = vars.get(ref[1]!);
    if (next === undefined) throw new Error(`undeclared ${ref[1]}`);
    return resolveRgba(next, vars, depth + 1);
  }
  const mix = /^color-mix\(in oklab,\s*([\s\S]+)\)$/.exec(v);
  if (mix) {
    const [a, b] = args(mix[1]!).map((part) => {
      const pct = /\s(\d+(?:\.\d+)?)%$/.exec(part);
      return { color: pct ? part.slice(0, pct.index) : part, pct: pct ? Number(pct[1]) / 100 : undefined };
    }) as [{ color: string; pct?: number }, { color: string; pct?: number }];
    const pb = b.pct ?? (a.pct !== undefined ? 1 - a.pct : 0.5);
    const pa = a.pct ?? 1 - pb;
    const ca = resolveRgba(a.color, vars, depth + 1);
    const cb = resolveRgba(b.color, vars, depth + 1);
    // CSS Color 5: premultiplied interpolation; transparent contributes alpha only.
    const alpha = (ca[3] * pa + cb[3] * pb) / (pa + pb);
    if (alpha === 0) return [0, 0, 0, 0];
    const la = toOklab([ca[0], ca[1], ca[2]]);
    const lb = toOklab([cb[0], cb[1], cb[2]]);
    const wa = ca[3] * pa;
    const wb = cb[3] * pb;
    const rgb = fromOklab(la.map((c, i) => (c * wa + lb[i]! * wb) / (wa + wb)) as unknown as Rgb);
    return [...rgb, alpha];
  }
  throw new Error(`cannot resolve ${v}`);
}

/** Resolve a value to opaque sRGB. Supports #hex, white, black, transparent, var(), color-mix(in oklab, …).
    Translucent results are composited over `over` (default white). */
export function resolve(value: string, vars: Map<string, string>, over: Rgb = [1, 1, 1]): Rgb {
  const [r, g, b, a] = resolveRgba(value, vars, 0);
  return [r, g, b].map((c, i) => c * a + over[i]! * (1 - a)) as unknown as Rgb;
}

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
