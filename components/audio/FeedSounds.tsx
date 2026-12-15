'use client';

import { useEffect } from 'react';
import { subscribeAudioBus } from '@/lib/audio/bus';
import { cueForIncomingPost } from '@/lib/audio/cues';
import { getAudioEngine } from '@/lib/audio/engine';
import SoundToggle from './SoundToggle';

export default function FeedSounds() {
  useEffect(() => {
    const engine = getAudioEngine();
    engine.hydrate();
    const unlock = () => engine.unlock();
    window.addEventListener('pointerdown', unlock);
    const unsubscribe = subscribeAudioBus((event) => {
      if (event.type === 'cue') {
        engine.playCue(event.id);
        return;
      }
      const cue = cueForIncomingPost(event.post);
      if (cue) engine.playCue(cue);
    });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      unsubscribe();
    };
  }, []);

  return <SoundToggle />;
}
