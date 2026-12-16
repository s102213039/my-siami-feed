const FALLBACK_HEX = '#94a3b8';

function parseHexRgb(hex: string): [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, '');
  const normalized = /^[0-9a-fA-F]{3}$/.test(cleaned)
    ? cleaned.split('').map((ch) => ch + ch).join('')
    : /^[0-9a-fA-F]{6}$/.test(cleaned)
      ? cleaned
      : FALLBACK_HEX.slice(1);

  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928
    ? srgb / 12.92
    : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * channelLuminance(r)
    + 0.7152 * channelLuminance(g)
    + 0.0722 * channelLuminance(b)
  );
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastingTextColor(hexColor: string): '#080604' | '#ffffff' {
  const [r, g, b] = parseHexRgb(hexColor);
  const bgLum = relativeLuminance(r, g, b);
  const darkLum = relativeLuminance(8, 6, 4);
  const whiteLum = 1;

  return contrastRatio(darkLum, bgLum) >= contrastRatio(whiteLum, bgLum)
    ? '#080604'
    : '#ffffff';
}
