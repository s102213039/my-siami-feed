import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";

function lin(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const r = lin((value >> 16) & 255);
  const g = lin((value >> 8) & 255);
  const b = lin(value & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

function themeBlock(css: string, name: string): Record<string, string> {
  const match = css.match(new RegExp(`\\[data-theme="${name}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`));
  assert.ok(match, `missing theme ${name}`);
  const tokens: Record<string, string> = {};
  for (const entry of (match[1] ?? "").matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)) {
    if (entry[1] && entry[2]) tokens[entry[1]] = entry[2];
  }
  return tokens;
}

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

for (const name of ["light", "dark"]) {
  test(`${name} text pairs meet WCAG AA (4.5:1)`, () => {
    const tokens = themeBlock(css, name);
    const pairs: Array<[string, string]> = [
      ["ink", "bg"],
      ["ink", "surface"],
      ["ink", "elevated"],
      ["muted", "bg"],
      ["muted", "surface"],
      ["muted", "elevated"],
      ["accent", "bg"],
      ["accent", "surface"],
      ["accent", "elevated"],
      ["on-accent", "accent-fill"],
      ["up", "bg"],
      ["up", "surface"],
      ["down", "bg"],
      ["down", "surface"],
    ];
    for (const [fg, bg] of pairs) {
      const ratio = contrast(tokens[fg] as string, tokens[bg] as string);
      assert.ok(ratio >= 4.5, `${name} ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
  });
}

for (const name of ["contrast", "aaa"]) {
  test(`${name} text pairs are at least 7:1`, () => {
    const tokens = themeBlock(css, name);
    const pairs: Array<[string, string]> = [
      ["ink", "bg"],
      ["ink", "surface"],
      ["ink", "elevated"],
      ["muted", "bg"],
      ["muted", "surface"],
      ["muted", "elevated"],
      ["accent", "bg"],
      ["accent", "surface"],
      ["accent", "elevated"],
      ["on-accent", "accent-fill"],
      ["up", "bg"],
      ["up", "surface"],
      ["down", "bg"],
      ["down", "surface"],
    ];
    for (const [fg, bg] of pairs) {
      const ratio = contrast(tokens[fg] as string, tokens[bg] as string);
      assert.ok(ratio >= 7, `${name} ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
  });
}
