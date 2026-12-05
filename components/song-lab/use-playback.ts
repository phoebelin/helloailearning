'use client';

import { useCallback, useEffect, useRef } from 'react';
import { isCurrent, playSamples } from '@/lib/song-lab/audio-player';

/**
 * Play samples and call `onTick(seconds)` every frame while they're the sound
 * playing. `onDone` runs when the time is up or another sound replaces this one.
 */
export function usePlayback() {
  const frame = useRef<number | null>(null);
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  return useCallback((samples: Float32Array, seconds: number, onTick: (t: number) => void, onDone: () => void) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    const token = playSamples(samples);
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      if (!isCurrent(token) || t > seconds) {
        frame.current = null;
        onDone();
        return;
      }
      onTick(t);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return token;
  }, []);
}
