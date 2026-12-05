/**
 * Toy planner. Fills in a spec sheet (your settings are kept, blanks are
 * guessed), then writes the tune as audio codes left to right, each picked
 * by a weighted die over scored options (temperature 0.85, ACE-Step's default).
 */

import { CODE_COUNT, CODE_SECONDS, TOPICS } from '@/lib/data/song-lab-data';
import type { AudioCode, Mood, Note, PromptIntent, SongSpec } from '@/types/song-lab';
import { rngOf, type Rng } from './rng';

export const PLANNER_TEMPERATURE = 0.85;

const CALM_MOODS: Mood[] = ['calm', 'dreamy', 'sad'];

export function guessSpec(intent: PromptIntent, specSeed: number): SongSpec {
  const r = rngOf(specSeed * 31 + intent.topic.length);
  const t = TOPICS[intent.topic];
  const tempo =
    intent.speed === 'fast'
      ? { value: 140, fromPrompt: true }
      : intent.speed === 'slow'
        ? { value: 70, fromPrompt: true }
        : { value: Math.round((t.tempo + (r() - 0.5) * 20) / 2) * 2, fromPrompt: false };
  const mood = intent.mood
    ? { value: intent.mood, fromPrompt: true }
    : { value: t.moods[Math.floor(r() * t.moods.length)], fromPrompt: false };
  const instrument = intent.instrument
    ? { value: intent.instrument, fromPrompt: true }
    : {
        value: mood.value === 'excited' ? ('synth' as const) : CALM_MOODS.includes(mood.value) ? ('piano' as const) : ('guitar' as const),
        fromPrompt: false,
      };
  const key = { value: mood.value === 'sad' || mood.value === 'dreamy' ? ('minor' as const) : ('major' as const), fromPrompt: false };
  return { tempo, mood, instrument, key };
}

/** Scored options for the next code. Favours small steps, starting notes on the beat, and ending on a home note. */
export function nextCodeOptions(seq: AudioCode[], tempo: number): [AudioCode, number][] {
  const k = seq.length;
  if (k >= CODE_COUNT) return [];
  const beat = 60 / tempo;
  const prev = seq[k - 1];
  let since = 0;
  for (let i = k - 1; i >= 0 && seq[i].kind !== 'hit'; i--) since++;
  const due = k === 0 || (since + 1) * CODE_SECONDS >= beat * 0.85;
  let prevDegree = 4;
  for (let i = k - 1; i >= 0; i--) {
    if (seq[i].kind !== 'rest') {
      prevDegree = seq[i].degree;
      break;
    }
  }
  const options: [AudioCode, number][] = [];
  if (prev && prev.kind !== 'rest') options.push([{ kind: 'hold', degree: prev.degree }, due ? -0.5 : 2.6]);
  if (k > 0) options.push([{ kind: 'rest', degree: -1 }, (k % 10 >= 8 ? 1.6 : -1) + (prev?.kind === 'rest' ? -1.5 : 0)]);
  for (let d = 0; d < 12; d++) {
    const step = Math.abs(d - prevDegree);
    let s = (due ? 2.2 : -1.2) + [1, 2, 1.3, 0.3, 0.2, -0.5, -1][Math.min(step, 6)];
    if ([0, 2, 4, 7, 9].includes(d)) s += 0.4;
    if (k >= CODE_COUNT - 2) s += d === 0 || d === 7 ? 3 : -1;
    options.push([{ kind: 'hit', degree: d }, s]);
  }
  return options;
}

export function pickCode(seq: AudioCode[], tempo: number, rng: Rng): AudioCode {
  const o = nextCodeOptions(seq, tempo);
  const e = o.map(([, s]) => Math.exp(s / PLANNER_TEMPERATURE));
  const z = e.reduce((a, b) => a + b, 0);
  let x = rng() * z;
  for (let i = 0; i < o.length; i++) {
    if ((x -= e[i]) <= 0) return o[i][0];
  }
  return o[0][0];
}

export function writeCodes(spec: SongSpec, specSeed: number, intent: PromptIntent): AudioCode[] {
  const r = rngOf(specSeed * 977 + intent.topic.length * 13 + spec.tempo.value);
  const codes: AudioCode[] = [];
  while (codes.length < CODE_COUNT) codes.push(pickCode(codes, spec.tempo.value, r));
  return codes;
}

/** Codes → notes: a hit starts a note, holds lengthen it, rests break it. */
export function notesOf(codes: AudioCode[]): Note[] {
  const notes: Note[] = [];
  let cur: Note | null = null;
  codes.forEach((c, k) => {
    if (c.kind === 'hit') {
      cur = { start: k * CODE_SECONDS, dur: CODE_SECONDS, degree: c.degree };
      notes.push(cur);
    } else if (c.kind === 'hold' && cur) cur.dur += CODE_SECONDS;
    else cur = null;
  });
  return notes;
}

/** A stable code number for display (the real codebook has ~64,000 entries). */
export function codeId(c: AudioCode): number {
  if (c.kind === 'rest') return 40961;
  return ((c.degree * 3 + (c.kind === 'hit' ? 0 : 1)) * 7919 + 3301) % 64000;
}

/** The first note's degree for a code (holds look back to their note). */
export function soundingDegree(codes: AudioCode[], i: number): number | null {
  if (codes[i]?.kind === 'rest') return null;
  let j = i;
  while (j > 0 && codes[j].kind === 'hold') j--;
  return codes[j]?.degree ?? null;
}

/** Tonic frequency: lower for calm moods. */
export function baseFrequency(spec: SongSpec): number {
  return CALM_MOODS.includes(spec.mood.value) ? 392 : 523.25;
}
