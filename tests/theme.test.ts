import assert from "node:assert/strict";
import { test } from "vitest";
import vm from "node:vm";
import {
  EXPLICIT_THEMES,
  READING_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyReadingMode,
  applyThemeChoice,
  isExplicitTheme,
  isReadingMode,
  readStoredReading,
  readStoredTheme,
  scheduledTheme,
  themeBootScript,
  writeReadingMode,
  writeThemeChoice,
  type ReadingMode,
  type ThemeChoice,
  type ThemeRoot,
  type ThemeStorage,
} from "../lib/theme.ts";

function memoryStorage(initial: Record<string, string> = {}): ThemeStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? (data[key] ?? null) : null;
    },
    setItem(key, value) {
      data[key] = value;
    },
  };
}

function memoryRoot(): ThemeRoot & { attrs: Record<string, string> } {
  const attrs: Record<string, string> = {};
  return {
    attrs,
    setAttribute(name, value) {
      attrs[name] = value;
    },
    removeAttribute(name) {
      delete attrs[name];
    },
  };
}

test("explicit themes include the five choices and reject junk", () => {
  for (const theme of EXPLICIT_THEMES) {
    assert.equal(isExplicitTheme(theme), true);
  }
  assert.equal(isExplicitTheme("system"), false);
  assert.equal(isExplicitTheme("blue"), false);
  assert.equal(isExplicitTheme(null), false);
  assert.equal(isExplicitTheme(""), false);
});

test("stored theme falls back to dark", () => {
  assert.equal(readStoredTheme(memoryStorage()), "dark");
  assert.equal(readStoredTheme(memoryStorage({ [THEME_STORAGE_KEY]: "nope" })), "dark");
  assert.equal(readStoredTheme(memoryStorage({ [THEME_STORAGE_KEY]: "night" })), "night");
  assert.equal(readStoredTheme(memoryStorage({ [THEME_STORAGE_KEY]: "system" })), "system");
});

test("apply and write theme set or clear data-theme", () => {
  const cases: ThemeChoice[] = ["light", "dark", "contrast", "paper", "night", "system"];
  for (const choice of cases) {
    const root = memoryRoot();
    const storage = memoryStorage();
    writeThemeChoice(storage, root, choice);
    assert.equal(storage.getItem(THEME_STORAGE_KEY), choice);
    if (choice === "system") {
      assert.equal(root.attrs["data-theme"], undefined);
    } else {
      assert.equal(root.attrs["data-theme"], choice);
    }
  }

  const root = memoryRoot();
  applyThemeChoice(root, "paper");
  applyThemeChoice(root, "system");
  assert.equal(root.attrs["data-theme"], undefined);
});

test("reading mode only persists compact and roomy on the element", () => {
  assert.equal(isReadingMode("compact"), true);
  assert.equal(isReadingMode("roomy"), true);
  assert.equal(isReadingMode("default"), true);
  assert.equal(isReadingMode("huge"), false);

  assert.equal(readStoredReading(memoryStorage()), "default");
  assert.equal(readStoredReading(memoryStorage({ [READING_STORAGE_KEY]: "compact" })), "compact");
  assert.equal(readStoredReading(memoryStorage({ [READING_STORAGE_KEY]: "default" })), "default");

  const modes: ReadingMode[] = ["compact", "default", "roomy"];
  for (const mode of modes) {
    const root = memoryRoot();
    const storage = memoryStorage();
    writeReadingMode(storage, root, mode);
    assert.equal(storage.getItem(READING_STORAGE_KEY), mode);
    if (mode === "default") {
      assert.equal(root.attrs["data-reading"], undefined);
    } else {
      assert.equal(root.attrs["data-reading"], mode);
    }
  }

  const root = memoryRoot();
  applyReadingMode(root, "roomy");
  applyReadingMode(root, "default");
  assert.equal(root.attrs["data-reading"], undefined);
});

test("taipei schedule turns dark at 18:00", () => {
  assert.equal(scheduledTheme(new Date("2026-12-15T09:30:00Z")), "light");
  assert.equal(scheduledTheme(new Date("2026-12-15T10:00:00Z")), "dark");
  assert.equal(scheduledTheme(new Date("2026-12-15T15:30:00Z")), "dark");
  assert.equal(readStoredTheme(memoryStorage({ [THEME_STORAGE_KEY]: "schedule" })), "schedule");
});

test("boot script applies theme and reading before paint", () => {
  function run(stored: Record<string, string>) {
    const attrs: Record<string, string> = {};
    const context = {
      document: {
        documentElement: {
          setAttribute(name: string, value: string) {
            attrs[name] = value;
          },
          removeAttribute(name: string) {
            delete attrs[name];
          },
        },
      },
      localStorage: {
        getItem(key: string) {
          return Object.prototype.hasOwnProperty.call(stored, key) ? stored[key] : null;
        },
      },
      Intl,
      Date,
    };
    vm.runInNewContext(themeBootScript(), context);
    return attrs;
  }

  assert.deepEqual(run({ [THEME_STORAGE_KEY]: "night", [READING_STORAGE_KEY]: "roomy" }), {
    "data-theme": "night",
    "data-reading": "roomy",
  });
  assert.deepEqual(run({ [THEME_STORAGE_KEY]: "system", [READING_STORAGE_KEY]: "default" }), {});
  assert.deepEqual(run({ [THEME_STORAGE_KEY]: "nope" }), { "data-theme": "dark" });
  assert.deepEqual(run({}), { "data-theme": "dark" });
  assert.equal(themeBootScript().includes("siami-theme"), true);
  assert.equal(run({ [THEME_STORAGE_KEY]: "schedule" })["data-theme"], scheduledTheme());
  assert.equal(themeBootScript().includes("Asia/Taipei"), true);
});
