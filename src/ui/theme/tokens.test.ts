import { colors, noticeColors, statusColors } from './tokens';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Position on the colour wheel in degrees: 0 is red, 120 is green, 240 is blue. */
function hue(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (max === r) return (((g - b) / range + 6) % 6) * 60;
  return max === g ? ((b - r) / range + 2) * 60 : ((r - g) / range + 4) * 60;
}

describe('status colours', () => {
  test.each([
    ['confirmed', 'green', 100, 160],
    ['pending_confirmation', 'amber', 20, 50],
    ['cancelled', 'red', 0, 10],
  ] as const)('%s is %s', (status, _colour, from, to) => {
    for (const color of Object.values(statusColors[status])) {
      expect(hue(color)).toBeGreaterThanOrEqual(from);
      expect(hue(color)).toBeLessThanOrEqual(to);
    }
  });
});

describe('colour contrast (WCAG AA needs 4.5:1 for text)', () => {
  test('the helper matches the known black on white ratio', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  const pairs: [name: string, foreground: string, background: string][] = [
    ['text on background', colors.text, colors.background],
    ['muted text on background', colors.textMuted, colors.background],
    ['muted text on surface', colors.textMuted, colors.surface],
    ['danger text on surface', colors.danger, colors.surface],
    ['primary button', colors.onPrimary, colors.primary],
    ['primary button, pressed', colors.onPrimary, colors.primaryPressed],
    ['danger button', colors.onDanger, colors.danger],
    ['danger button, pressed', colors.onDanger, colors.dangerPressed],
    ['accent on surface', colors.accent, colors.surface],
  ];
  for (const [status, badge] of Object.entries(statusColors)) {
    pairs.push([`${status} badge`, badge.text, badge.background]);
  }
  for (const [tone, notice] of Object.entries(noticeColors)) {
    pairs.push([`${tone} notice`, notice.text, notice.background]);
  }

  test.each(pairs)('%s', (_name, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  const shapes: [name: string, foreground: string, background: string][] = [
    ['edge of a field', colors.fieldBorder, colors.surface],
    ['edge of a field on the page', colors.fieldBorder, colors.background],
    ['edge of the field in use', colors.accent, colors.surface],
    ['edge of a wrong field', colors.danger, colors.surface],
  ];
  for (const [tone, notice] of Object.entries(noticeColors)) {
    shapes.push([`${tone} symbol`, notice.icon, notice.background]);
  }

  test.each(shapes)('%s needs 3:1', (_name, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3);
  });
});
