'use client';

import React, { useEffect, useState } from 'react';
import {
  MUTE_EVENT,
  MUTE_STORAGE_KEY,
  addMute,
  emptyMutes,
  parseMutes,
  removeMute,
} from '@/lib/x/mute.mjs';

type Mutes = { authors: string[]; keywords: string[] };

function writeMutes(next: Mutes) {
  window.localStorage.setItem(MUTE_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(MUTE_EVENT));
  return next;
}

export default function XMuteBar({ onChange }: { onChange: (mutes: Mutes) => void }) {
  const [mutes, setMutes] = useState<Mutes>(emptyMutes());
  const [author, setAuthor] = useState('');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    const read = () => {
      const next = parseMutes(window.localStorage.getItem(MUTE_STORAGE_KEY));
      setMutes(next);
      onChange(next);
    };
    const timer = window.setTimeout(read, 0);
    window.addEventListener(MUTE_EVENT, read);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(MUTE_EVENT, read);
    };
  }, [onChange]);

  return (
    <section className="mb-4" aria-label="靜音">
      <div className="flex flex-wrap gap-2">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setMutes(writeMutes(addMute(mutes, 'authors', author)));
            setAuthor('');
          }}
        >
          <input
            aria-label="靜音作者"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            placeholder="作者"
            className="w-32 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-accent"
          />
          <button type="submit" className="rounded-full border border-line bg-surface px-3 py-2 text-xs text-ink transition hover:border-accent hover:text-accent">
            加入作者
          </button>
        </form>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setMutes(writeMutes(addMute(mutes, 'keywords', keyword)));
            setKeyword('');
          }}
        >
          <input
            aria-label="靜音關鍵字"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="關鍵字"
            className="w-32 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-accent"
          />
          <button type="submit" className="rounded-full border border-line bg-surface px-3 py-2 text-xs text-ink transition hover:border-accent hover:text-accent">
            加入關鍵字
          </button>
        </form>
      </div>
      <ul className="mt-2 flex flex-wrap gap-2">
        {mutes.authors.map((item) => (
          <li key={`a-${item}`}>
            <button
              type="button"
              aria-label={`解除作者 ${item}`}
              onClick={() => setMutes(writeMutes(removeMute(mutes, 'authors', item)))}
              className="rounded-full bg-elevated px-3 py-1 text-xs text-accent"
            >
              @{item} 解除
            </button>
          </li>
        ))}
        {mutes.keywords.map((item) => (
          <li key={`k-${item}`}>
            <button
              type="button"
              aria-label={`解除關鍵字 ${item}`}
              onClick={() => setMutes(writeMutes(removeMute(mutes, 'keywords', item)))}
              className="rounded-full bg-elevated px-3 py-1 text-xs text-accent"
            >
              {item} 解除
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
