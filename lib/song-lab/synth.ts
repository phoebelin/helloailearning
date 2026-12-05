/**
 * Pure sample synthesis (no Web Audio here, so it's unit-testable). Produces
 * mono Float32Array samples at SAMPLE_RATE; `audio-player.ts` plays them.
 */

import { CODE_COUNT, CODE_SECONDS, ROUNDS } from '@/lib/data/song-lab-data';
import type { AudioCode, ExampleSong, Note, SongSpec, SynthOptions, Voice } from '@/types/song-lab';
import { baseFrequency, notesOf } from './planner';
import { rngOf } from './rng';

export const SAMPLE_RATE = 22050;

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const TAU = 2 * Math.PI;

const WAVES: Record<Voice, (p: number) => number> = {
  bare: (p) => Math.sin(p),
  piano: (p) => Math.sin(p) + 0.3 * Math.sin(2 * p) + 0.15 * Math.sin(3 * p),
  synth: (p) => {
    let s = 0;
    for (let k = 1; k < 6; k++) s += Math.sin(k * p) / k;
    return s * 0.7;
  },
  guitar: (p) => {
    const x = (p / TAU) % 1;
    return x < 0.5 ? 4 * x - 1 : 3 - 4 * x;
  },
};
const DECAY: Record<Voice, number> = { bare: 1.5, piano: 2.2, synth: 1, guitar: 4 };

/** Frequency of a scale degree (degrees above 6 go up an octave). */
export function degreeFrequency(base: number, degree: number, minor: boolean, detune = 0): number {
  const scale = minor ? MINOR : MAJOR;
  const semis = scale[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7) + detune;
  return base * 2 ** (semis / 12);
}

export function synth(o: SynthOptions): Float32Array {
  const len = Math.floor((o.length + 0.5) * SAMPLE_RATE);
  const out = new Float32Array(len);
  const wave = WAVES[o.voice];
  const decay = DECAY[o.voice];
  const dr = rngOf((o.seed ?? 1) * 53 + 7);
  for (const n of o.notes) {
    const det = o.detune ? (dr() - 0.5) * 2 * o.detune : 0;
    const f = degreeFrequency(o.base, n.degree, o.key === 'minor', det);
    const st = Math.floor(n.start * SAMPLE_RATE);
    const dur = Math.floor((n.dur + 0.12) * SAMPLE_RATE);
    for (let k = 0; k < dur && st + k < len; k++) {
      const t = k / SAMPLE_RATE;
      const env = Math.min(1, t * 200) * Math.exp(-decay * t) * Math.min(1, (dur - k) / (0.03 * SAMPLE_RATE));
      out[st + k] += 0.5 * env * wave(TAU * f * t);
    }
  }
  if (o.bass && o.tempo) {
    const beat = 60 / o.tempo;
    for (let t0 = 0; t0 < o.length; t0 += beat * 2) {
      const st = Math.floor(t0 * SAMPLE_RATE);
      const dur = Math.floor(beat * 2 * SAMPLE_RATE);
      for (let k = 0; k < dur && st + k < len; k++) {
        const t = k / SAMPLE_RATE;
        out[st + k] += 0.18 * Math.min(1, t * 50) * Math.exp(-1.4 * t) * Math.sin((TAU * o.base) / 4 * t);
      }
    }
  }
  const res = o.blur && o.blur > 1 ? movingAverage(out, Math.round(o.blur)) : out;
  let peak = 0;
  for (const v of res) peak = Math.max(peak, Math.abs(v));
  const gain = peak ? 0.8 / peak : 1;
  const mel = o.melody ?? 1;
  const nz = o.noise ?? 0;
  const r = rngOf((o.seed ?? 1) * 31 + 5);
  for (let k = 0; k < len; k++) res[k] = res[k] * gain * mel + nz * 0.55 * (r() * 2 - 1);
  return limit(res, 0.95);
}

export function movingAverage(x: Float32Array, w: number): Float32Array {
  const out = new Float32Array(x.length);
  let acc = 0;
  for (let k = 0; k < x.length; k++) {
    acc += x[k];
    if (k >= w) acc -= x[k - w];
    out[k] = acc / Math.min(k + 1, w);
  }
  return out;
}

function limit(x: Float32Array, max: number): Float32Array {
  let p = 0;
  for (const v of x) p = Math.max(p, Math.abs(v));
  if (p > max) for (let k = 0; k < x.length; k++) x[k] *= max / p;
  return x;
}

// ---------------------------------------------------------------------------
// Songs
// ---------------------------------------------------------------------------

export function exampleSongNotes(s: ExampleSong): Note[] {
  const half = 60 / s.tempo / 2;
  return s.melody.map((d, i) => ({ start: i * half, dur: half, degree: d }));
}

export function exampleSongSeconds(s: ExampleSong): number {
  return (s.melody.length * 60) / s.tempo / 2;
}

export function exampleSongAudio(s: ExampleSong): Float32Array {
  return synth({ notes: exampleSongNotes(s), length: exampleSongSeconds(s), tempo: s.tempo, voice: s.voice, key: s.key, base: s.base, bass: true });
}

export const SONG_SECONDS = CODE_COUNT * CODE_SECONDS;

/** The finished song: the planner's tune played with the spec's instrument. */
export function renderSong(codes: AudioCode[], spec: SongSpec, seed: number, overrides: Partial<SynthOptions> = {}): Float32Array {
  return synth({
    notes: notesOf(codes),
    length: SONG_SECONDS,
    tempo: spec.tempo.value,
    voice: spec.instrument.value,
    key: spec.key.value,
    base: baseFrequency(spec),
    bass: true,
    seed,
    ...overrides,
  });
}

/** Mix settings for a cleanup round: static → wobbly, blurred hint → muffled with hiss → clean. */
export function roundMix(round: number): Partial<SynthOptions> {
  if (round >= ROUNDS) return {};
  const a = round / ROUNDS;
  return { melody: a === 0 ? 0 : 0.25 + 0.75 * a, noise: Math.pow(1 - a, 1.2), blur: Math.round((1 - a) * 70), detune: (1 - a) * 2.5 };
}

export function roundAudio(codes: AudioCode[], spec: SongSpec, seed: number, round: number): Float32Array {
  return renderSong(codes, spec, seed, roundMix(round));
}

/** Every round, half a second each, back to back (for "Listen as it cleans"). */
export const CLEAN_SEGMENT_SECONDS = 0.5;
export function cleaningSequence(codes: AudioCode[], spec: SongSpec, seed: number): Float32Array {
  const n = Math.floor(CLEAN_SEGMENT_SECONDS * SAMPLE_RATE);
  const out = new Float32Array(n * (ROUNDS + 1));
  for (let rd = 0; rd <= ROUNDS; rd++) {
    const p = roundAudio(codes, spec, seed, rd);
    for (let k = 0; k < n; k++) out[rd * n + k] = p[(rd * n + k) % p.length];
  }
  return out;
}

/** A single bare note (tapping a code tile or a slice). */
export function noteBlip(degree: number, base: number, minor = false): Float32Array {
  return synth({ notes: [{ start: 0, dur: 0.22, degree }], length: 0.3, voice: 'bare', key: minor ? 'minor' : 'major', base });
}

/** Grid values sent straight to the speaker, without a decoder: a buzz. */
export function rawGridAudio(values: number[], seconds: number): Float32Array {
  const rate = values.length / seconds;
  const rep = Math.max(1, Math.floor(SAMPLE_RATE / rate));
  const out = new Float32Array(values.length * rep);
  values.forEach((v, i) => out.fill(v * 0.6, i * rep, (i + 1) * rep));
  return out;
}

/** Two short barks: a sound the models never practised on. */
export function barkAudio(): Float32Array {
  const len = Math.floor(1.2 * SAMPLE_RATE);
  const out = new Float32Array(len);
  const r = rngOf(3);
  for (const st of [0.1, 0.55]) {
    for (let k = 0; k < 0.25 * SAMPLE_RATE; k++) {
      const t = k / SAMPLE_RATE;
      const env = Math.exp(-t * 14) * Math.min(1, t * 300);
      out[Math.floor(st * SAMPLE_RATE) + k] += env * (0.6 * Math.sin(TAU * (520 - 600 * t) * t) + 0.5 * (r() * 2 - 1));
    }
  }
  return out;
}

/** The autoencoder's copy of a sound: blurrier and noisier the less it has practised. */
export function compressedCopy(original: Float32Array, skill: number): Float32Array {
  const w = Math.round(60 * (1 - skill)) + 1;
  const out = movingAverage(original, w);
  const r = rngOf(5);
  for (let k = 0; k < out.length; k++) out[k] = out[k] * (0.5 + 0.5 * skill) + (r() * 2 - 1) * 0.3 * (1 - skill);
  return out;
}
