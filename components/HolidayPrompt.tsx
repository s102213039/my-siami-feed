"use client";

import { useSyncExternalStore } from "react";
import { holidaySuggestion } from "@/lib/holiday";
import { readStoredTheme, writeThemeChoice } from "@/lib/theme";

const DISMISS_KEY = "siami-holiday-dismiss";
const HOLIDAY_EVENT = "siami-holiday-change";

function readDismiss(): string {
  try {
    return localStorage.getItem(DISMISS_KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(HOLIDAY_EVENT, onStoreChange);
  window.addEventListener("siami-theme-change", onStoreChange);
  return () => {
    window.removeEventListener(HOLIDAY_EVENT, onStoreChange);
    window.removeEventListener("siami-theme-change", onStoreChange);
  };
}

export function HolidayPrompt() {
  const dismissed = useSyncExternalStore(subscribe, readDismiss, () => "");
  const theme = useSyncExternalStore(subscribe, () => readStoredTheme(localStorage), () => "system" as const);
  const suggestion = holidaySuggestion(new Date());
  if (!suggestion || dismissed === suggestion.id || theme === suggestion.theme) return null;

  function dismiss() {
    if (!suggestion) return;
    localStorage.setItem(DISMISS_KEY, suggestion.id);
    window.dispatchEvent(new Event(HOLIDAY_EVENT));
  }

  function accept() {
    if (!suggestion) return;
    writeThemeChoice(localStorage, document.documentElement, suggestion.theme);
    localStorage.setItem(DISMISS_KEY, suggestion.id);
    window.dispatchEvent(new Event("siami-theme-change"));
    window.dispatchEvent(new Event(HOLIDAY_EVENT));
  }

  return (
    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">
      <p>今天適合「{suggestion.label}」。要切換嗎？</p>
      <div className="flex gap-2">
        <button type="button" onClick={accept} className="rounded-full bg-accent-fill px-3 py-1.5 text-on-accent">
          切換
        </button>
        <button type="button" onClick={dismiss} className="rounded-full border border-line px-3 py-1.5">
          關閉
        </button>
      </div>
    </div>
  );
}
