/**
 * Development-only music provider: synthesises a short cheerful melody as WAV so
 * the full canvas flow works with no API keys. The melody is derived from the
 * lyrics, so different songs sound different. Refused in production.
 */

import type { MusicProvider } from './types';

const SAMPLE_RATE = 22050;
const MOCK_SECONDS = 12;
// C-major pentatonic, two octaves (Hz)
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

export function synthMelodyWav(seedText: string, seconds = MOCK_SECONDS): Uint8Array {
  const n = SAMPLE_RATE * seconds;
  const pcm = new Int16Array(n);
  const rand = rng(hash(seedText));
  const beat = 0.3; // seconds per note
  const motif = Array.from({ length: 8 }, () => Math.floor(rand() * SCALE.length));

  for (let noteIdx = 0; noteIdx * beat < seconds; noteIdx++) {
    // Repeat the motif with small variations so it sounds like a tune.
    const degree = (motif[noteIdx % motif.length] + (Math.floor(noteIdx / 16) % 2 ? 2 : 0)) % SCALE.length;
    const freq = SCALE[degree];
    const bass = SCALE[[0, 3, 4, 0][Math.floor(noteIdx / 4) % 4]] / 2;
    const start = Math.floor(noteIdx * beat * SAMPLE_RATE);
    const len = Math.floor(beat * SAMPLE_RATE);
    for (let i = 0; i < len && start + i < n; i++) {
      const t = i / SAMPLE_RATE;
      const env = Math.min(1, t * 60) * Math.exp(-t * 6);
      const lead = Math.sin(2 * Math.PI * freq * t) * 0.35 + Math.sin(4 * Math.PI * freq * t) * 0.08;
      const low = Math.sin(2 * Math.PI * bass * t) * 0.18;
      pcm[start + i] = Math.max(-32767, Math.min(32767, (lead * env + low) * 32767 * 0.8));
    }
  }

  const dataSize = pcm.byteLength;
  const buf = new ArrayBuffer(44 + dataSize);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, SAMPLE_RATE, true);
  v.setUint32(28, SAMPLE_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, dataSize, true);
  new Int16Array(buf, 44).set(pcm);
  return new Uint8Array(buf);
}

export const mockMusicProvider: MusicProvider = {
  id: 'mock',
  async generate({ lyrics, stylePrompt }) {
    await new Promise((r) => setTimeout(r, 4000));
    return {
      audio: synthMelodyWav(lyrics + stylePrompt),
      mimeType: 'audio/wav',
      provider: 'mock',
      providerParams: { note: 'development mock — synthesized melody, no vocals', seconds: MOCK_SECONDS },
      musicPromptSent: JSON.stringify({ style: stylePrompt, lyrics }),
      durationSec: MOCK_SECONDS,
    };
  },
};
