function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function computeFurPalette(furHex: string): {
  outline: string;
  shade: string;
  highlight: string;
  mouthStroke: string;
} {
  const lum = getRelativeLuminance(furHex);
  const { r, g, b } = hexToRgb(furHex);

  if (lum < 0.12) {
    // Very dark or pure black fur: use lighter outline & soft highlight so features stay clear
    return {
      outline: '#6a6570',
      shade: rgbToHex(r + 22, g + 22, b + 26),
      highlight: rgbToHex(r + 55, g + 55, b + 65),
      mouthStroke: '#e6dfe8',
    };
  }

  if (lum > 0.82) {
    // Very light or pure white fur: crisp warm outline so rabbit stands out on light backgrounds
    return {
      outline: '#5c4b3f',
      shade: rgbToHex(r - 22, g - 20, b - 18),
      highlight: '#ffffff',
      mouthStroke: '#4a3b31',
    };
  }

  return {
    outline: rgbToHex(r * 0.45, g * 0.45, b * 0.45),
    shade: rgbToHex(r * 0.86, g * 0.86, b * 0.86),
    highlight: rgbToHex(r + (255 - r) * 0.35, g + (255 - g) * 0.35, b + (255 - b) * 0.35),
    mouthStroke: rgbToHex(r * 0.35, g * 0.35, b * 0.35),
  };
}
