'use client';

import { useEffect } from 'react';
import { subscribeAudioBus } from '@/lib/audio/bus';
import { cueForIncomingPost } from '@/lib/audio/cues';
import { loadAudioEngine } from '@/lib/audio/loadEngine';
import SoundToggle from './SoundToggle';

export default function FeedSounds() {
  useEffect(() => {
    let dead = false;
    const ready = () => loadAudioEngine().then((engine) => (dead ? null : engine));
    const unlock = () => {
      void ready().then((engine) => engine?.unlock());
    };
    window.addEventListener('pointerdown', unlock);
    const unsubscribe = subscribeAudioBus((event) => {
      void ready().then((engine) => {
        if (!engine) return;
        if (event.type === 'cue') {
          engine.playCue(event.id);
          return;
        }
        const cue = cueForIncomingPost(event.post);
        if (cue) engine.playCue(cue);
      });
    });

    return () => {
      dead = true;
      window.removeEventListener('pointerdown', unlock);
      unsubscribe();
    };
  }, []);

  return <SoundToggle />;
}
