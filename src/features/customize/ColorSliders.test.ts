import { expect, it } from 'vitest';
import { hexToHueLightness, hslToHex } from './ColorSliders';

it('returns to the same hue and lightness', () => {
  for (const [h, l] of [[0, 50], [120, 40], [215, 70], [300, 30]] as const) {
    const [hue, light] = hexToHueLightness(hslToHex(h, l));
    expect(Math.abs(hue - h)).toBeLessThanOrEqual(1);
    expect(Math.abs(light - l)).toBeLessThanOrEqual(1);
  }
});
