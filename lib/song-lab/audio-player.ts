/**
 * One shared AudioContext for Song Lab, created on the first user gesture.
 * Only one sound plays at a time; each play returns a token so animations can
 * stop when their sound is replaced.
 */

import { SAMPLE_RATE } from './synth';

let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let token = 0;
const listeners = new Set<() => void>();

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function stopSource() {
  if (source) {
    try {
      source.onended = null;
      source.stop();
    } catch {
      // already stopped
    }
    source = null;
  }
}

/** Play samples (replacing anything playing). Returns this sound's token. */
export function playSamples(samples: Float32Array): number {
  token++;
  stopSource();
  const mine = token;
  const ac = context();
  if (ac && samples.length) {
    try {
      const buf = ac.createBuffer(1, samples.length, SAMPLE_RATE);
      buf.getChannelData(0).set(samples);
      source = ac.createBufferSource();
      source.buffer = buf;
      source.connect(ac.destination);
      source.onended = () => {
        if (token === mine) {
          source = null;
          listeners.forEach((l) => l());
        }
      };
      source.start();
    } catch {
      // Audio unavailable (e.g. blocked); animations still run.
    }
  }
  listeners.forEach((l) => l());
  return mine;
}

export function stopAudio(): void {
  token++;
  stopSource();
  listeners.forEach((l) => l());
}

/** True while the sound with this token is the latest one started. */
export function isCurrent(t: number): boolean {
  return t === token;
}

export function onPlaybackChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
