"use client";

import { useSyncExternalStore } from "react";
import {
  readStoredTheme,
  writeThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "淺色" },
  { value: "dark", label: "深色" },
  { value: "contrast", label: "高對比" },
  { value: "aaa", label: "超高對比" },
  { value: "paper", label: "紙張" },
  { value: "night", label: "深夜藍" },
  { value: "christmas", label: "聖誕午夜" },
  { value: "lunar", label: "農曆新年" },
  { value: "schedule", label: "依時間" },
  { value: "system", label: "跟隨系統" },
];

const THEME_EVENT = "siami-theme-change";

function readTheme(): ThemeChoice {
  return readStoredTheme(localStorage);
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function applyTheme(choice: ThemeChoice) {
  writeThemeChoice(localStorage, document.documentElement, choice);
  window.dispatchEvent(new Event(THEME_EVENT));
}

function serverTheme(): ThemeChoice {
  return "system";
}

export function ThemeToggle() {
  const choice = useSyncExternalStore(subscribe, readTheme, serverTheme);

  function select(next: ThemeChoice) {
    try {
      applyTheme(next);
    } catch {
      /* private mode or blocked storage */
    }
  }

  return (
    <div
      role="group"
      aria-label="色彩主題"
      className="no-print inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1"
    >
      {OPTIONS.map((option) => {
        const pressed = choice === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => select(option.value)}
            className={
              pressed
                ? "rounded-md bg-accent-fill px-3 py-1.5 text-sm text-on-accent"
                : "rounded-md px-3 py-1.5 text-sm text-ink hover:bg-elevated"
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
