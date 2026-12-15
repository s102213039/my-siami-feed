"use client";

import { useSyncExternalStore } from "react";
import {
  readStoredReading,
  writeReadingMode,
  type ReadingMode,
} from "@/lib/theme";

const OPTIONS: { value: ReadingMode; label: string }[] = [
  { value: "compact", label: "緊湊" },
  { value: "default", label: "標準" },
  { value: "roomy", label: "寬鬆" },
];

const READING_EVENT = "siami-reading-change";

function readMode(): ReadingMode {
  return readStoredReading(localStorage);
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(READING_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(READING_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function serverMode(): ReadingMode {
  return "default";
}

export function ReadingControl() {
  const mode = useSyncExternalStore(subscribe, readMode, serverMode);

  function select(next: ReadingMode) {
    try {
      writeReadingMode(localStorage, document.documentElement, next);
      window.dispatchEvent(new Event(READING_EVENT));
    } catch {
      /* private mode or blocked storage */
    }
  }

  return (
    <div
      role="group"
      aria-label="文章閱讀"
      className="no-print inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1"
    >
      {OPTIONS.map((option) => {
        const pressed = mode === option.value;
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
