'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { AccentControl } from '@/components/AccentControl';
import { ReadingControl } from '@/components/ReadingControl';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ACCENT_STORAGE_KEY, adjustAccent, normalizeHex } from '@/lib/accent';
import {
  clampSpeechRate,
  pickChineseVoice,
  rankChineseVoices,
  SPEECH_RATES,
  type VoiceLike,
} from '@/lib/audio/speech';
import {
  readSpeechPrefs,
  serverSpeechPrefs,
  subscribeSpeechPrefs,
  writeSpeechRate,
  writeSpeechVoice,
} from '@/lib/audio/speechPrefs';
import { readStoredTheme } from '@/lib/theme';

const RATE_LABELS: Record<string, string> = {
  '0.8': '慢',
  '1': '標準',
  '1.2': '稍快',
  '1.4': '快',
};

const selectClass =
  'select-field w-full rounded-lg border border-line/60 bg-elevated py-2 pl-3 text-xs text-ink outline-none focus:border-accent';

function SpeechSettingsSection() {
  const prefs = useSyncExternalStore(subscribeSpeechPrefs, readSpeechPrefs, serverSpeechPrefs);
  const [voices, setVoices] = useState<VoiceLike[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    const load = () => {
      setVoices(rankChineseVoices(synth.getVoices()));
    };
    load();
    synth.addEventListener('voiceschanged', load);
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);

  const effectiveVoiceURI = prefs.voiceURI || pickChineseVoice(voices)?.voiceURI || '';

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-muted">
        <span className="mb-1 block">朗讀語速</span>
        <select
          aria-label="朗讀語速"
          value={String(prefs.rate)}
          onChange={(event) => writeSpeechRate(clampSpeechRate(Number(event.target.value)))}
          className={selectClass}
        >
          {SPEECH_RATES.map((item) => (
            <option key={item} value={item}>
              {RATE_LABELS[String(item)]} ({item}x)
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs font-medium text-muted">
        <span className="mb-1 block">中文聲音</span>
        <select
          aria-label="中文聲音"
          value={effectiveVoiceURI}
          onChange={(event) => writeSpeechVoice(event.target.value)}
          className={selectClass}
        >
          {voices.length === 0 ? (
            <option value="">瀏覽器預設中文聲音</option>
          ) : (
            voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name}
              </option>
            ))
          )}
        </select>
      </label>
    </div>
  );
}

/** Keeps custom accent color synchronized on initial page load even while the settings drawer is closed. */
export function useSyncStoredAccent() {
  useEffect(() => {
    const sync = () => {
      try {
        const picked = normalizeHex(localStorage.getItem(ACCENT_STORAGE_KEY) ?? '') ?? '';
        const root = document.documentElement;
        if (!picked) {
          root.style.removeProperty('--accent');
          return;
        }
        const styles = getComputedStyle(root);
        const backgrounds = ['--bg', '--surface'].map((token) =>
          styles.getPropertyValue(token).trim(),
        );
        const result = adjustAccent(picked, backgrounds);
        root.style.setProperty('--accent', result.color);
      } catch {
        /* ignore blocked storage */
      }
    };

    const handleChange = () => {
      requestAnimationFrame(sync);
    };

    // Touch readStoredTheme to keep theme sync consistent
    readStoredTheme(localStorage);
    handleChange();
    window.addEventListener('siami-theme-change', handleChange);
    window.addEventListener('siami-accent-change', handleChange);
    return () => {
      window.removeEventListener('siami-theme-change', handleChange);
      window.removeEventListener('siami-accent-change', handleChange);
    };
  }, []);
}

export default function SettingsDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        className="flex h-full w-full max-w-sm flex-col border-l border-line/60 bg-bg text-ink shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-line/40 px-5 py-4">
          <h2 id="settings-drawer-title" className="text-base font-semibold text-ink">
            介面與朗讀設定
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
              外觀主題
            </h3>
            <ThemeToggle />
          </section>

          <section className="space-y-2.5 border-t border-line/30 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
              強調色
            </h3>
            <AccentControl />
          </section>

          <section className="space-y-2.5 border-t border-line/30 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
              閱讀密度
            </h3>
            <ReadingControl />
          </section>

          <section className="space-y-2.5 border-t border-line/30 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
              語音朗讀
            </h3>
            <SpeechSettingsSection />
          </section>

          <section className="space-y-2 border-t border-line/30 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
              站內工具
            </h3>
            <div className="flex flex-wrap gap-2 text-xs">
              <Link
                href="/design"
                onClick={onClose}
                className="rounded-lg border border-line/50 bg-surface px-3 py-2 font-medium text-ink transition hover:border-accent hover:text-accent"
              >
                設計系統
              </Link>
              <Link
                href="/themes"
                onClick={onClose}
                className="rounded-lg border border-line/50 bg-surface px-3 py-2 font-medium text-ink transition hover:border-accent hover:text-accent"
              >
                主題預覽
              </Link>
              <Link
                href="/sound-lab"
                onClick={onClose}
                className="rounded-lg border border-line/50 bg-surface px-3 py-2 font-medium text-ink transition hover:border-accent hover:text-accent"
              >
                音效實驗室
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
