import {
  ACCENT_CONTRAST_WARNING,
  MIN_TEXT_CONTRAST,
  accentContrastWarning,
  chooseOnColor,
  chosenTextContrast,
  MIN_SURFACE_LIGHTNESS,
  contrastRatio,
  isSurfaceTooDark,
  luminance,
  oklabLightness,
  normalizeHex,
  onColorFor,
} from './contrast';

describe('contrast (phase 4)', () => {
  it('always reaches 4.5:1 with the better of black and white text', () => {
    // A coarse sweep of the RGB cube: the text colour chosen for any background must read.
    const steps = [0, 51, 102, 153, 204, 255];
    const hex = (n: number) => n.toString(16).padStart(2, '0');
    for (const r of steps) {
      for (const g of steps) {
        for (const b of steps) {
          const background = `#${hex(r)}${hex(g)}${hex(b)}`;
          const text = onColorFor(background) === 'dark' ? '#000000' : '#FFFFFF';
          expect(contrastRatio(background, text), background).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  describe('on-colour rule: dark, then light, then darkest', () => {
    const real = { dark: luminance('#0B2A3C'), light: 1, darkest: 0 };

    it('keeps the default palette choices', () => {
      expect(chooseOnColor('#7CC4EE', real).choice).toBe('dark');
      expect(chooseOnColor('#D63A14', real).choice).toBe('light');
    });

    it('falls back to the darkest text on mid-tones the other two can not serve', () => {
      for (const grey of ['#7C7C7C', '#828282']) {
        const result = chooseOnColor(grey, real);
        expect(result.choice, grey).toBe('darkest');
        expect(result.ratio, grey).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      }
      expect(chosenTextContrast('#828282', real)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('always reaches 4.5:1 over a sample of the RGB cube', () => {
      const steps = [0, 40, 80, 120, 130, 160, 200, 255];
      const hex = (n: number) => n.toString(16).padStart(2, '0');
      for (const r of steps) {
        for (const g of steps) {
          for (const b of steps) {
            const background = `#${hex(r)}${hex(g)}${hex(b)}`;
            expect(chosenTextContrast(background, real), background).toBeGreaterThanOrEqual(
              MIN_TEXT_CONTRAST,
            );
          }
        }
      }
    });
  });

  it('flags a pale accent on a pale surface and accepts the default pair', () => {
    expect(accentContrastWarning('#F0E68C', '#F4F7FA')).toBe(true);
    expect(accentContrastWarning('#D63A14', '#F4F7FA')).toBe(false);
    expect(ACCENT_CONTRAST_WARNING).toContain('3:1');
  });

  it('flips the warning around the 3:1 limit', () => {
    // #767676 on white is 4.54:1, #949494 on white is 3.03:1, #A0A0A0 is 2.6:1.
    expect(accentContrastWarning('#949494', '#FFFFFF')).toBe(false);
    expect(accentContrastWarning('#A0A0A0', '#FFFFFF')).toBe(true);
  });

  it('normalises hex colours to upper case', () => {
    expect(normalizeHex(' #7cc4ee ')).toBe('#7CC4EE');
  });
});

describe('surface lightness rule (API: OKLab L at least 0.86)', () => {
  it('computes OKLab lightness', () => {
    expect(oklabLightness('#FFFFFF')).toBeCloseTo(1, 3);
    expect(oklabLightness('#000000')).toBeCloseTo(0, 3);
    expect(oklabLightness('#808080')).toBeCloseTo(0.5999, 3);
  });

  it('accepts the default and a warm light surface, refuses dark ones', () => {
    expect(isSurfaceTooDark('#F4F7FA')).toBe(false);
    expect(isSurfaceTooDark('#E6DFD3')).toBe(false);
    expect(isSurfaceTooDark('#101418')).toBe(true);
    expect(isSurfaceTooDark('#808080')).toBe(true);
  });

  it('switches exactly at 0.86 along the grey axis', () => {
    const grey = (n: number) => `#${n.toString(16).padStart(2, '0').repeat(3)}`;
    const first = Array.from({ length: 256 }, (_, n) => n).find((n) => !isSurfaceTooDark(grey(n)));
    expect(first).toBeDefined();
    expect(oklabLightness(grey(first as number))).toBeGreaterThanOrEqual(MIN_SURFACE_LIGHTNESS);
    expect(oklabLightness(grey((first as number) - 1))).toBeLessThan(MIN_SURFACE_LIGHTNESS);
  });
});
