import { useState } from 'react';

const SATURATION = 0.65;

/** Hue 0-360 and lightness 0-100, at one pleasant saturation. */
export function hslToHex(hue: number, lightness: number): string {
  const l = lightness / 100;
  const a = SATURATION * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

export function hexToHueLightness(hex: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const hue = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(hue * 60), Math.round((max - d / 2) * 100)];
}

interface ColorSlidersProps {
  color: string;
  /** Follows the finger. */
  onPreview: (hex: string) => void;
  /** Once the finger is lifted. */
  onPick: (hex: string) => void;
}

/** Replaces the browser's own colour picker, which looks different on every device and ignores Hebrew. */
export function ColorSliders({ color, onPreview, onPick }: ColorSlidersProps) {
  const [[hue, light], setValue] = useState(() => {
    const [h, l] = hexToHueLightness(color);
    return [h, Math.min(90, Math.max(20, l))] as [number, number];
  });
  const [touched, setTouched] = useState(false);
  const change = (h: number, l: number) => {
    setTouched(true);
    setValue([h, l]);
    onPreview(hslToHex(h, l));
  };
  const done = () => {
    if (!touched) return;
    setTouched(false);
    onPick(hslToHex(hue, light));
  };
  const finish = { onPointerUp: done, onPointerCancel: done, onKeyUp: done, onBlur: done };
  const rainbow = [0, 60, 120, 180, 240, 300, 360].map((h) => hslToHex(h, 60)).join(', ');

  return (
    <div className="color-sliders">
      <input type="range" min={0} max={359} value={hue} aria-label="גוון" {...finish}
        style={{ background: `linear-gradient(to left, ${rainbow})` }}
        onChange={(e) => change(Number(e.target.value), light)} />
      <input type="range" min={20} max={90} value={light} aria-label="בהירות" {...finish}
        style={{ background: `linear-gradient(to left, ${hslToHex(hue, 20)}, ${hslToHex(hue, 55)}, ${hslToHex(hue, 90)})` }}
        onChange={(e) => change(hue, Number(e.target.value))} />
    </div>
  );
}
