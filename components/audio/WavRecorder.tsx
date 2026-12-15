'use client';

import { useState } from 'react';
import { useAudioEngine } from './useAudioEngine';

function downloadWav(bytes: Uint8Array) {
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  const url = URL.createObjectURL(new Blob([body], { type: 'audio/wav' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'siami-lab.wav';
  link.click();
  URL.revokeObjectURL(url);
}

export default function WavRecorder() {
  const { engine, snapshot } = useAudioEngine();
  const [empty, setEmpty] = useState(false);

  const toggle = () => {
    if (snapshot.recording) {
      const wav = engine.stopRecording();
      if (!wav || wav.byteLength <= 44) {
        setEmpty(true);
        return;
      }
      setEmpty(false);
      downloadWav(wav);
      return;
    }
    setEmpty(false);
    engine.startRecording();
  };

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-zinc-50">錄音</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        把目前聽到的聲音錄成單聲道 WAV，最長兩分鐘。停止後會下載 siami-lab.wav。
      </p>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={snapshot.recording}
        className="mt-4 rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
      >
        {snapshot.recording ? '停止並下載 WAV' : '開始錄音'}
      </button>
      {empty && <p className="mt-2 text-xs text-zinc-500">這一段沒有錄到聲音。</p>}
    </section>
  );
}
