'use client';

import { useEffect, useState } from 'react';
import { getAudioEngine, type AudioEngine, type EngineSnapshot } from '@/lib/audio/engine';

export function useAudioEngine(): { engine: AudioEngine; snapshot: EngineSnapshot } {
  const engine = getAudioEngine();
  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() => engine.getSnapshot());

  useEffect(() => {
    const unsubscribe = engine.subscribe(() => setSnapshot(engine.getSnapshot()));
    engine.hydrate();
    return unsubscribe;
  }, [engine]);

  return { engine, snapshot };
}
