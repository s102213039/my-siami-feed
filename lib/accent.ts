export const ACCENT_STORAGE_KEY = "siami-accent";

const MINIMUM_CONTRAST = 4.5;

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function parseHex(value: string): [number, number, number] | null {
  const match = value.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  const hex = parseInt(match[1] ?? "", 16);
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

export function normalizeHex(value: string): string | null {
  const rgb = parseHex(value);
  if (!rgb) return null;
  return `#${rgb.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function mix(from: string, to: string, amount: number): string {
  const start = parseHex(from);
  const end = parseHex(to);
  if (!start || !end) return from;
  const mixed = start.map((part, index) => Math.round(part + ((end[index] ?? part) - part) * amount));
  return `#${mixed.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

export function adjustAccent(
  color: string,
  backgrounds: string[],
  minimum = MINIMUM_CONTRAST,
): { color: string; adjusted: boolean } {
  const hex = normalizeHex(color) ?? "#b33b0b";
  const surfaces = backgrounds.map((item) => normalizeHex(item)).filter((item): item is string => item !== null);
  const worst = (candidate: string) => Math.min(...surfaces.map((surface) => contrastRatio(candidate, surface)));
  if (surfaces.length === 0 || worst(hex) >= minimum) {
    return { color: hex, adjusted: normalizeHex(color) === null };
  }

  let best = hex;
  let bestRatio = worst(hex);
  for (const target of ["#000000", "#ffffff"]) {
    for (let step = 1; step <= 20; step += 1) {
      const next = mix(hex, target, step / 20);
      const ratio = worst(next);
      if (ratio > bestRatio) {
        best = next;
        bestRatio = ratio;
      }
      if (ratio >= minimum) return { color: next, adjusted: true };
    }
  }
  return { color: best, adjusted: true };
}
