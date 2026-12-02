import { readFileSync } from 'node:fs';
import { contrastRatio } from './contrast';

/*
 * jsdom does not evaluate color-mix() nor relative colours. This test reads the numbers of the
 * formulas from tokens.css, applies the same OKLab arithmetic and measures the WCAG contrast of
 * every text colour on every ground it can sit on, for surfaces all over the colour cube.
 */
type Triple = [number, number, number];

const clean = (path: string) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = clean('src/styles/tokens.css').replace(/\s+/g, ' ');

function read(pattern: RegExp): string[] {
  const match = pattern.exec(css);
  if (!match) throw new Error(`tokens.css no longer matches ${pattern}`);
  return match.slice(1);
}

const hexToken = (name: string) => read(new RegExp(`--${name}: (#[0-9a-f]{6});`, 'i'))[0];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklab(hex: string): Triple {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function linearRgb([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The colour as painted, in 8-bit sRGB. */
function paint(lab: Triple): string {
  return `#${linearRgb(lab)
    .map((c) =>
      Math.round(clamp(toGamma(clamp(c))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** color-mix(in oklab, a share, b). */
const mix = (a: Triple, b: Triple, share: number): Triple =>
  [0, 1, 2].map((i) => a[i] * share + b[i] * (1 - share)) as Triple;

const WHITE: Triple = [1, 0, 0];
const ink = oklab(hexToken('color-ink'));

const [floor, floorA, fadeA, floorB, fadeB] = read(
  /--tint-ground: oklab\( from var\(--color-surface\) max\(l, ([\d.]+)\) calc\(a \* clamp\(0, 1 - \(([\d.]+) - l\) \* ([\d.]+), 1\)\) calc\(b \* clamp\(0, 1 - \(([\d.]+) - l\) \* ([\d.]+), 1\)\) \)/,
).map(Number);
const [mutedMax, slope, offset, mutedA, mutedB] = read(
  /--color-ink-muted: oklab\( from var\(--tint-ground\) min\(([\d.]+), calc\(l \* ([\d.]+) - ([\d.]+)\)\) (-?[\d.]+) (-?[\d.]+) \)/,
).map(Number);

const share = (token: string, of: string) =>
  Number(read(new RegExp(`--${token}: color-mix\\(in oklab, var\\(--${of}\\) (\\d+)%`))[0]) / 100;
const cardShare = share('tint-card', 'tint-ground');
const hoverShare = share('tint-hover', 'color-ink');
const softShare = share('tint-primary', 'color-primary');

function grounds(surface: string) {
  const [l, a, b] = oklab(surface);
  const chroma = clamp(1 - (floor - l) * fadeA);
  const ground: Triple = [Math.max(l, floor), a * chroma, b * chroma];
  const card = mix(ground, WHITE, cardShare);
  const muted: Triple = [Math.min(mutedMax, ground[0] * slope - offset), mutedA, mutedB];
  return { ground, card, hover: mix(ink, card, hoverShare), muted };
}

/** Every combination of these channel values: 16^3 surfaces, black, white and primaries included. */
const CHANNELS = Array.from({ length: 16 }, (_, i) => (i * 17).toString(16).padStart(2, '0'));
const CUBE = CHANNELS.flatMap((r) => CHANNELS.flatMap((g) => CHANNELS.map((b) => `#${r}${g}${b}`)));

const NAMED = [
  hexToken('color-surface'),
  '#e6dfd3', // pale beige reported by the audit
  '#101418', // near black reported by the audit
  '#808080',
  '#0b1f3a',
  '#ffdcfa', // light and saturated: the weakest case of the muted text
];

describe('derived tints (tokens.css)', () => {
  it('uses the same numbers for both chroma channels of the ground', () => {
    expect([floorA, floorB]).toEqual([floor, floor]);
    expect(fadeB).toBe(fadeA);
  });

  it('leaves the default surface and muted text as they were', () => {
    const surface = hexToken('color-surface');
    const { ground, muted } = grounds(surface);
    expect(paint(ground)).toBe(surface);
    expect(paint(muted)).toBe(hexToken('color-ink-muted'));
  });

  it('keeps a surface that is light enough exactly as the company chose it', () => {
    for (const surface of ['#e6dfd3', '#ffffff', '#ffff00']) {
      expect(paint(grounds(surface).ground)).toBe(surface);
    }
  });

  it('keeps main and muted text at 4.5:1 on every ground, for any surface', () => {
    const failures: string[] = [];
    for (const surface of [...NAMED, ...CUBE]) {
      const { ground, card, hover, muted } = grounds(surface);
      for (const [name, background] of Object.entries({ ground, card, hover })) {
        for (const [text, colour] of Object.entries({ ink, muted })) {
          const ratio = contrastRatio(paint(colour), paint(background));
          if (ratio < 4.5) failures.push(`${surface} ${text} on ${name}: ${ratio.toFixed(2)}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it('stays readable in a browser without relative colours', () => {
    // The first declaration of the ground is the fallback; the muted text then keeps its hex value.
    const fallbackShare = share('tint-ground', 'color-surface');
    const muted = hexToken('color-ink-muted');
    const lowest = Math.min(
      ...CUBE.flatMap((surface) => {
        const ground = mix(oklab(surface), WHITE, fallbackShare);
        const card = mix(ground, WHITE, cardShare);
        return [ground, card, mix(ink, card, hoverShare)].map((background) =>
          contrastRatio(muted, paint(background)),
        );
      }),
    );
    expect(lowest).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the main text at 4.5:1 on the tint of any primary colour', () => {
    const lowest = Math.min(
      ...CUBE.map((primary) =>
        contrastRatio(paint(ink), paint(mix(oklab(primary), WHITE, softShare))),
      ),
    );
    expect(lowest).toBeGreaterThanOrEqual(4.5);
  });

  it('draws every ground from the readable one, never from the raw surface', () => {
    const sheets = clean('src/styles.css') + clean('src/styles/shell.css');
    expect(sheets).not.toMatch(/var\(--color-surface\)|\b(bg|text)-surface\b/);
    // An alias of the inline theme is resolved on :root and would ignore the preview scope.
    expect(sheets).toMatch(/\.theme-scope\s*\{\s*background:\s*var\(--tint-ground\);/);
    expect(sheets).not.toContain('var(--color-ground)');
    // Only the declarations of the ground itself read the raw surface.
    const uses = css.match(/var\(--color-surface\)/g) ?? [];
    expect(uses).toHaveLength(2);
  });
});
