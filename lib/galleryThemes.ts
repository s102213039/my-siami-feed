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
