export const THEME_STORAGE_KEY = "siami-theme";

export const EXPLICIT_THEMES = ["light", "dark", "contrast", "paper"] as const;

export type ExplicitTheme = (typeof EXPLICIT_THEMES)[number];

export type ThemeChoice = ExplicitTheme | "system";

export function isExplicitTheme(value: string | null): value is ExplicitTheme {
  return EXPLICIT_THEMES.some((theme) => theme === value);
}
