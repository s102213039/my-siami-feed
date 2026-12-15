"use client";

import { useEffect, useRef, useState } from "react";

export const GALLERY_THEMES = [
  "light",
  "dark",
  "contrast",
  "aaa",
  "paper",
  "night",
  "christmas",
  "lunar",
] as const;

export type GalleryTheme = (typeof GALLERY_THEMES)[number];

const PAIRS = [
  { fg: "--ink", bg: "--bg", label: "ink 對 bg" },
  { fg: "--muted", bg: "--bg", label: "muted 對 bg" },
  { fg: "--muted", bg: "--surface", label: "muted 對 surface" },
  { fg: "--accent", bg: "--bg", label: "accent 對 bg" },
  { fg: "--accent", bg: "--surface", label: "accent 對 surface" },
  { fg: "--on-accent", bg: "--accent-fill", label: "on-accent 對 accent-fill" },
  { fg: "--up", bg: "--bg", label: "up 對 bg" },
  { fg: "--down", bg: "--bg", label: "down 對 bg" },
] as const;

type Rgb = readonly [number, number, number];

function parseRgb(value: string): Rgb | null {
  const match = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb: Rgb): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

function contrastRatio(fg: Rgb, bg: Rgb): number {
  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

export function ContrastTable({ theme }: { theme: GalleryTheme }) {
  const probes = useRef<HTMLDivElement>(null);
  const [ratios, setRatios] = useState<(number | null)[]>(() => PAIRS.map(() => null));

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const root = probes.current;
      if (!root || root.dataset.theme !== theme) return;
      const next = PAIRS.map((_, index) => {
        const node = root.querySelector<HTMLElement>(`[data-pair="${index}"]`);
        if (!node) return null;
        const style = getComputedStyle(node);
        const fg = parseRgb(style.color);
        const bg = parseRgb(style.backgroundColor);
        // ponytail: opaque sRGB only; composite alpha first if a token gains transparency
        if (!fg || !bg) return null;
        return contrastRatio(fg, bg);
      });
      setRatios(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [theme]);

  return (
    <>
      <div
        ref={probes}
        data-theme={theme}
        aria-hidden="true"
        className="pointer-events-none absolute h-px w-px overflow-hidden"
      >
        {PAIRS.map((pair, index) => (
          <span
            key={pair.label}
            data-pair={index}
            style={{ backgroundColor: `var(${pair.bg})`, color: `var(${pair.fg})` }}
          />
        ))}
      </div>
      <table className="mt-6 w-full border-collapse border border-line bg-surface text-left text-sm text-ink">
        <caption className="px-2 py-1 text-left text-sm font-medium text-ink">對比</caption>
        <thead>
          <tr>
            <th className="border border-line px-2 py-1 font-medium">配對</th>
            <th className="border border-line px-2 py-1 font-medium">對比</th>
            <th className="border border-line px-2 py-1 font-medium">結果</th>
          </tr>
        </thead>
        <tbody>
          {PAIRS.map((pair, index) => {
            const ratio = ratios[index];
            return (
              <tr key={pair.label}>
                <td className="border border-line px-2 py-1">{pair.label}</td>
                <td className="border border-line px-2 py-1 tabular-nums">
                  {ratio === null ? "計算中" : ratio.toFixed(1)}
                </td>
                <td className="border border-line px-2 py-1">
                  {ratio === null ? "計算中" : ratio >= 4.5 ? "通過" : "不足"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
