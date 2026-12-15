'use client';

import { useState } from 'react';
import {
  clampPatch,
  defaultSynthPatch,
  parsePatch,
  serializePatch,
  type SynthPatch,
} from '@/lib/audio/patch';
import { useAudioEngine } from './useAudioEngine';

const selectClass = 'mt-2 w-full appearance-none rounded-xl border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat py-2 pr-10 pl-3 text-sm text-zinc-100 outline-none focus:border-[#ff7447]';
const chevron = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1.5 6 6.5 11 1.5'/%3E%3C/svg%3E")`;

function Slider(props: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="text-xs text-zinc-400">
      {props.label}
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
        className="mt-2 w-full accent-[#ff7447]"
      />
    </label>
  );
}

export default function SynthEditor() {
  const { engine } = useAudioEngine();
  const [patch, setPatch] = useState<SynthPatch>(defaultSynthPatch);
  const [jsonText, setJsonText] = useState(() => serializePatch(defaultSynthPatch()));
  const [jsonError, setJsonError] = useState('');

  const update = (next: SynthPatch) => {
    const clamped = clampPatch(next);
    setPatch(clamped);
    setJsonText(serializePatch(clamped));
    setJsonError('');
  };

  const applyJson = () => {
    const parsed = parsePatch(jsonText);
    if (!parsed) {
      setJsonError('這段 JSON 無法套用。');
      return;
    }
    setPatch(parsed);
    setJsonText(serializePatch(parsed));
    setJsonError('');
  };

  const download = () => {
    const json = serializePatch(patch);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'siami-synth-patch.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mt-8 rounded-2xl border border-[#2a201c] bg-[#14100f] p-4">
      <h2 className="text-lg font-semibold text-zinc-50">音效合成器</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        調整起音、衰減、延音、釋音、波形與濾波器。匯出的 JSON 就是目前聽到的設定。
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Slider label={`起音 ${patch.attackMs} ms`} min={5} max={800} step={1} value={patch.attackMs} onChange={(attackMs) => update({ ...patch, attackMs })} />
        <Slider label={`衰減 ${patch.decayMs} ms`} min={5} max={900} step={1} value={patch.decayMs} onChange={(decayMs) => update({ ...patch, decayMs })} />
        <Slider label={`延音 ${patch.sustain.toFixed(2)}`} min={0} max={1} step={0.01} value={patch.sustain} onChange={(sustain) => update({ ...patch, sustain })} />
        <Slider label={`釋音 ${patch.releaseMs} ms`} min={20} max={1200} step={1} value={patch.releaseMs} onChange={(releaseMs) => update({ ...patch, releaseMs })} />
        <Slider label={`截止頻率 ${patch.filterHz} Hz`} min={80} max={8000} step={1} value={patch.filterHz} onChange={(filterHz) => update({ ...patch, filterHz })} />
        <Slider label={`共振 ${patch.filterQ.toFixed(2)}`} min={0.2} max={12} step={0.01} value={patch.filterQ} onChange={(filterQ) => update({ ...patch, filterQ })} />
        <Slider label={`音量 ${patch.gain.toFixed(3)}`} min={0.01} max={0.08} step={0.001} value={patch.gain} onChange={(gain) => update({ ...patch, gain })} />
        <Slider label={`音高 ${patch.noteHz} Hz`} min={80} max={1600} step={1} value={patch.noteHz} onChange={(noteHz) => update({ ...patch, noteHz })} />
        <label className="text-xs text-zinc-400">
          波形
          <select
            aria-label="合成器波形"
            value={patch.waveform}
            onChange={(event) => update({ ...patch, waveform: event.target.value as SynthPatch['waveform'] })}
            className={selectClass}
            style={{ backgroundImage: chevron }}
          >
            <option value="sine">正弦</option>
            <option value="triangle">三角</option>
            <option value="sawtooth">鋸齒</option>
            <option value="square">方波</option>
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          濾波器
          <select
            aria-label="濾波器"
            value={patch.filterType}
            onChange={(event) => update({ ...patch, filterType: event.target.value as SynthPatch['filterType'] })}
            className={selectClass}
            style={{ backgroundImage: chevron }}
          >
            <option value="lowpass">低通</option>
            <option value="highpass">高通</option>
            <option value="bandpass">帶通</option>
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => engine.previewPatch(patch)}
          className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
        >
          試聽
        </button>
        <button
          type="button"
          onClick={download}
          className="rounded-full border border-[#332721] px-4 py-2 text-sm text-zinc-100 hover:border-[#ff7447]/60"
        >
          匯出 JSON
        </button>
        <button
          type="button"
          onClick={applyJson}
          className="text-sm text-zinc-400 hover:text-zinc-100"
        >
          套用 JSON
        </button>
      </div>
      <textarea
        value={jsonText}
        onChange={(event) => {
          setJsonText(event.target.value);
          setJsonError('');
        }}
        rows={8}
        aria-label="合成器設定 JSON"
        spellCheck={false}
        className="mt-4 w-full rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 font-mono text-xs leading-5 text-zinc-100 outline-none focus:border-[#ff7447]"
      />
      {jsonError && <p className="mt-2 text-xs text-red-300">{jsonError}</p>}
    </section>
  );
}
