'use client';

import { useEffect, useRef } from 'react';
import { publishAudioBus } from '@/lib/audio/bus';
import { nextMarketCue, type MarketMove, type MarketQuoteLike } from '@/lib/audio/cues';

export function useMarketAudioCues(quotes: readonly MarketQuoteLike[]) {
  const state = useRef({ primed: false, moves: {} as Record<string, MarketMove> });

  useEffect(() => {
    const result = nextMarketCue(state.current.moves, quotes, state.current.primed);
    state.current = { primed: result.primed, moves: result.moves };
    if (result.cue) publishAudioBus({ type: 'cue', id: result.cue });
  }, [quotes]);
}
