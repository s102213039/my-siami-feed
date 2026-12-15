"use client";

import { useSyncExternalStore } from "react";
import { isExplicitTheme, THEME_STORAGE_KEY, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "淺色" },
  { value: "dark", label: "深色" },
  { value: "contrast", label: "高對比" },
  { value: "paper", label: "紙張" },
  { value: "system", label: "跟隨系統" },
];

const THEME_EVENT = "siami-theme-change";

function readTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isExplicitTheme(stored) || stored === "system") return stored;
  } catch {
    /* private mode or blocked storage */
  }
  return "system";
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
  localStorage.setItem(THEME_STORAGE_KEY, choice);
  if (isExplicitTheme(choice)) {
    document.documentElement.setAttribute("data-theme", choice);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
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
      className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1"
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
