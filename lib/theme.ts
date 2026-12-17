export const THEME_STORAGE_KEY = "siami-theme";

export const EXPLICIT_THEMES = ["light", "dark", "contrast", "aaa", "paper", "night", "christmas", "lunar"] as const;

export const READING_STORAGE_KEY = "siami-reading";

export const READING_MODES = ["compact", "default", "roomy"] as const;

export type ReadingMode = (typeof READING_MODES)[number];

export type ExplicitTheme = (typeof EXPLICIT_THEMES)[number];

export type ThemeChoice = ExplicitTheme | "system" | "schedule";

export function isExplicitTheme(value: string | null): value is ExplicitTheme {
  return EXPLICIT_THEMES.some((theme) => theme === value);
}

export interface ThemeRoot {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEFAULT_THEME: ThemeChoice = "dark";

export function readStoredTheme(storage: Pick<ThemeStorage, "getItem">): ThemeChoice {
  try {
    const stored = storage.getItem(THEME_STORAGE_KEY);
    if (isExplicitTheme(stored) || stored === "system" || stored === "schedule") return stored;
  } catch {
    /* private mode or blocked storage */
  }
  return DEFAULT_THEME;
}

export function taipeiHour(date = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Taipei",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date).find((part) => part.type === "hour");
  return Number(hour?.value ?? "0");
}

export function scheduledTheme(date = new Date()): "light" | "dark" {
  return taipeiHour(date) >= 18 ? "dark" : "light";
}

export function applyThemeChoice(root: ThemeRoot, choice: ThemeChoice): void {
  if (choice === "schedule") {
    root.setAttribute("data-theme", scheduledTheme());
    return;
  }
  if (isExplicitTheme(choice)) {
    root.setAttribute("data-theme", choice);
    return;
  }
  root.removeAttribute("data-theme");
}

export function writeThemeChoice(
  storage: ThemeStorage,
  root: ThemeRoot,
  choice: ThemeChoice,
): void {
  storage.setItem(THEME_STORAGE_KEY, choice);
  applyThemeChoice(root, choice);
}

export function isReadingMode(value: string | null): value is ReadingMode {
  return READING_MODES.some((mode) => mode === value);
}

export function readStoredReading(storage: Pick<ThemeStorage, "getItem">): ReadingMode {
  try {
    const stored = storage.getItem(READING_STORAGE_KEY);
    if (stored === "compact" || stored === "roomy") return stored;
  } catch {
    /* private mode or blocked storage */
  }
  return "default";
}

export function applyReadingMode(root: ThemeRoot, mode: ReadingMode): void {
  if (mode === "compact" || mode === "roomy") {
    root.setAttribute("data-reading", mode);
    return;
  }
  root.removeAttribute("data-reading");
}

export function writeReadingMode(
  storage: ThemeStorage,
  root: ThemeRoot,
  mode: ReadingMode,
): void {
  storage.setItem(READING_STORAGE_KEY, mode);
  applyReadingMode(root, mode);
}

export function themeBootScript(): string {
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var allowed=${JSON.stringify(EXPLICIT_THEMES)};if(t==="schedule"){var parts=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Taipei",hour:"numeric",hourCycle:"h23"}).formatToParts(new Date());var hour=0;for(var i=0;i<parts.length;i++){if(parts[i].type==="hour")hour=Number(parts[i].value);}document.documentElement.setAttribute("data-theme",hour>=18?"dark":"light");}else if(allowed.indexOf(t)!==-1){document.documentElement.setAttribute("data-theme",t);}else if(t==="system"){document.documentElement.removeAttribute("data-theme");}else{document.documentElement.setAttribute("data-theme",${JSON.stringify(DEFAULT_THEME)});}var r=localStorage.getItem(${JSON.stringify(READING_STORAGE_KEY)});if(r==="compact"||r==="roomy"){document.documentElement.setAttribute("data-reading",r);}else{document.documentElement.removeAttribute("data-reading");}}catch(e){}})();`;
}
