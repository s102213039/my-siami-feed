'use client';

import React, { useEffect, useState } from 'react';
import { feedShortcut, isTypingTarget } from '@/lib/x/shortcuts.mjs';

const ROWS = [
  ['j', '下一則'],
  ['k', '上一則'],
  ['o', '開啟永久頁'],
  ['s', '收藏'],
  ['?', '顯示或關閉這個說明'],
];

export default function XShortcutHelp({
  onNext,
  onPrev,
  onOpen,
  onSave,
}: {
  onNext: () => void;
  onPrev: () => void;
  onOpen: () => void;
  onSave: () => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }
      const action = feedShortcut(event.key, { typing: isTypingTarget(event.target) });
      if (!action) return;
      event.preventDefault();
      if (action === 'help') {
        setOpen((current) => !current);
        return;
      }
      if (open) return;
      if (action === 'next') onNext();
      if (action === 'prev') onPrev();
      if (action === 'open') onOpen();
      if (action === 'save') onSave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNext, onOpen, onPrev, onSave, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="x-shortcut-title"
        className="w-full max-w-md rounded-2xl border border-[#2a201c] bg-[#1b1715] p-6 text-zinc-100"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="x-shortcut-title" className="text-lg font-semibold text-zinc-50">快捷鍵</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {ROWS.map(([key, label]) => (
            <li key={key}>{key} {label}</li>
          ))}
        </ul>
        <button type="button" className="mt-6 text-sm font-medium text-[#ff7447]" onClick={() => setOpen(false)}>
          關閉
        </button>
      </div>
    </div>
  );
}
