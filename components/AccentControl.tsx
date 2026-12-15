"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ACCENT_STORAGE_KEY, adjustAccent, normalizeHex } from "@/lib/accent";
import { readStoredTheme } from "@/lib/theme";

const ACCENT_EVENT = "siami-accent-change";

function readAccent(): string {
  try {
    return normalizeHex(localStorage.getItem(ACCENT_STORAGE_KEY) ?? "") ?? "";
  } catch {
    return "";
  }
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(ACCENT_EVENT, onStoreChange);
  window.addEventListener("siami-theme-change", onStoreChange);
  return () => {
    window.removeEventListener(ACCENT_EVENT, onStoreChange);
    window.removeEventListener("siami-theme-change", onStoreChange);
  };
}

export function AccentControl() {
  const picked = useSyncExternalStore(subscribe, readAccent, () => "");
  const theme = useSyncExternalStore(subscribe, () => readStoredTheme(localStorage), () => "system" as const);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const root = document.documentElement;
      if (!picked) {
        root.style.removeProperty("--accent");
        setNotice(null);
        return;
      }
      const styles = getComputedStyle(root);
      const backgrounds = ["--bg", "--surface"].map((token) => styles.getPropertyValue(token).trim());
      const result = adjustAccent(picked, backgrounds);
      root.style.setProperty("--accent", result.color);
      setNotice(result.adjusted ? `對比不足，已調整為 ${result.color}` : null);
    });
    return () => cancelAnimationFrame(frame);
  }, [picked, theme]);

  function choose(value: string) {
    const hex = normalizeHex(value);
    if (!hex) return;
    localStorage.setItem(ACCENT_STORAGE_KEY, hex);
    window.dispatchEvent(new Event(ACCENT_EVENT));
  }

  function reset() {
    localStorage.removeItem(ACCENT_STORAGE_KEY);
    window.dispatchEvent(new Event(ACCENT_EVENT));
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-sm text-ink">
      <label className="inline-flex items-center gap-2">
        強調色
        <input
          type="color"
          value={picked || "#b33b0b"}
          onChange={(event) => choose(event.target.value)}
          aria-label="強調色"
          className="h-8 w-10 cursor-pointer rounded-md border border-line bg-surface p-1"
        />
      </label>
      {picked ? (
        <button type="button" onClick={reset} className="text-accent">
          恢復預設
        </button>
      ) : null}
      {notice ? <p className="text-xs text-muted">{notice}</p> : null}
    </div>
  );
}
