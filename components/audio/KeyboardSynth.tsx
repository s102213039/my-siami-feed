'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { midiInputSupported, midiNoteEvent } from '@/lib/audio/midi';
import { defaultSynthPatch } from '@/lib/audio/patch';
import { KEYBOARD_NOTES, keyboardNoteFor } from '@/lib/audio/stage';
import { useAudioEngine } from './useAudioEngine';

const BLACK_KEYS = new Set(['w', 'e', 't', 'y', 'u']);

function addKey(current: ReadonlySet<string>, key: string) {
  if (current.has(key)) return current;
  const next = new Set(current);
  next.add(key);
  return next;
}

function dropKey(current: ReadonlySet<string>, key: string) {
  if (!current.has(key)) return current;
  const next = new Set(current);
  next.delete(key);
  return next;
}

export default function KeyboardSynth() {
  const { engine } = useAudioEngine();
  const [held, setHeld] = useState<ReadonlySet<string>>(() => new Set());
  const [connected, setConnected] = useState(false);
  const [midiError, setMidiError] = useState('');
  const midiSupported = useSyncExternalStore(
    () => () => {},
    () => midiInputSupported(navigator),
    () => false,
  );

  const press = (key: string, hz: number) => {
    engine.beginNote(hz, defaultSynthPatch());
    setHeld((current) => addKey(current, key));
  };

  const release = (key: string, hz: number) => {
    engine.endNote(hz);
    setHeld((current) => dropKey(current, key));
  };

  useEffect(() => {
    const fromKeyboard = new Set<string>();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      const note = keyboardNoteFor(event.key);
      if (!note || fromKeyboard.has(note.key)) return;
      event.preventDefault();
      fromKeyboard.add(note.key);
      engine.beginNote(note.hz, defaultSynthPatch());
      setHeld((current) => addKey(current, note.key));
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const note = keyboardNoteFor(event.key);
      if (!note || !fromKeyboard.delete(note.key)) return;
      engine.endNote(note.hz);
      setHeld((current) => dropKey(current, note.key));
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      for (const note of KEYBOARD_NOTES) engine.endNote(note.hz);
      setHeld(new Set());
    };
  }, [engine]);

  const connectMidi = () => {
    if (!midiInputSupported(navigator)) return;
    void navigator.requestMIDIAccess().then((access) => {
      const onMessage = (event: MIDIMessageEvent) => {
        if (!event.data) return;
        const parsed = midiNoteEvent(event.data);
        if (!parsed) return;
        const key = KEYBOARD_NOTES.find((note) => note.hz === parsed.frequency)?.key ?? `midi-${parsed.note}`;
        if (parsed.type === 'on') press(key, parsed.frequency);
        else release(key, parsed.frequency);
      };
      for (const input of access.inputs.values()) {
        input.onmidimessage = onMessage;
      }
      setConnected(true);
      setMidiError('');
    }).catch(() => {
      setMidiError('MIDI 沒有連上');
    });
  };

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-zinc-50">鍵盤合成器</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        按住按鍵或鍵盤字母就發聲，放開就停。白鍵是 A S D F G H J K，黑鍵是 W E T Y U。在輸入框裡打字時不會出聲。
      </p>
      {midiSupported && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={connectMidi}
            className="rounded-full border border-[#3a302c] px-3 py-1 text-xs text-zinc-200 hover:border-[#ff7447]"
          >
            {connected ? 'MIDI 已連接' : '連接 MIDI'}
          </button>
          {midiError && <span className="text-xs text-zinc-500">{midiError}</span>}
        </div>
      )}
      <div className="mt-4 flex items-start gap-1 overflow-x-auto">
        {KEYBOARD_NOTES.map((note) => {
          const black = BLACK_KEYS.has(note.key);
          const down = held.has(note.key);
          return (
            <button
              key={note.key}
              type="button"
              aria-label={`${note.name}，鍵盤 ${note.key.toUpperCase()}`}
              aria-pressed={down}
              onPointerDown={(event) => {
                press(note.key, note.hz);
                try {
                  event.currentTarget.setPointerCapture(event.pointerId);
                } catch {
                  // A synthetic pointer has no id to capture. Releasing the key still stops the note.
                }
              }}
              onPointerUp={() => release(note.key, note.hz)}
              onPointerCancel={() => release(note.key, note.hz)}
              className={
                black
                  ? `h-24 w-10 shrink-0 rounded-md border text-[10px] font-semibold ${down ? 'border-[#ff7447] bg-[#ff7447] text-white' : 'border-[#2a201c] bg-[#1c1614] text-zinc-300'}`
                  : `h-36 w-12 shrink-0 rounded-md border text-[10px] font-semibold ${down ? 'border-[#ff7447] bg-[#ffb199] text-[#1a120f]' : 'border-[#3a302c] bg-[#f4efe9] text-[#1a120f]'}`
              }
            >
              <span className="block">{note.name}</span>
              <span className="mt-1 block uppercase">{note.key}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
