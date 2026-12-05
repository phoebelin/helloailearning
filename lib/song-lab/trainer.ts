/**
 * Counting model for the practice cards. It learns for real: every check
 * counts which token followed the one before the blank, and its guesses are
 * those counts turned into chances. Before any practice all guesses are equal.
 */

import type { TrainerItem, TrainerState } from '@/types/song-lab';

/** Every token starts with a small pretend count, so nothing is ever 0%. */
const PRIOR = 0.25;
const HISTORY = 10;

function nextRandom(seed: number): [number, number] {
  const s = (seed * 16807) % 2147483647;
  return [s, s / 2147483647];
}

export function probabilities(state: Pick<TrainerState, 'vocab' | 'counts'>, context: string): Record<string, number> {
  const c = state.counts[context] ?? {};
  const total = state.vocab.reduce((a, w) => a + (c[w] ?? 0) + PRIOR, 0);
  return Object.fromEntries(state.vocab.map((w) => [w, ((c[w] ?? 0) + PRIOR) / total]));
}

/** Highest first; ties keep vocabulary order. */
export function ranked(p: Record<string, number>): [string, number][] {
  return Object.entries(p).sort((a, b) => b[1] - a[1]);
}

/** True when the top two guesses are equal (it hasn't learned anything for this context). */
export function isTie(p: Record<string, number>): boolean {
  const r = ranked(p);
  return r.length > 1 && Math.abs(r[0][1] - r[1][1]) < 1e-9;
}

function withNewItem(s: TrainerState): TrainerState {
  let seed = s.seed;
  let x: number;
  [seed, x] = nextRandom(seed);
  const line = s.lines[Math.floor(x * s.lines.length)];
  [seed, x] = nextRandom(seed);
  const pos = 1 + Math.floor(x * (line.length - 1));
  const item: TrainerItem = { line, pos, context: line[pos - 1], truth: line[pos] };
  const before = probabilities(s, item.context);
  return { ...s, seed, item, phase: 'ask', before, guess: ranked(before)[0][0], wasRight: false };
}

function withCheck(s: TrainerState): TrainerState {
  const { context, truth } = s.item;
  const ctx = { ...(s.counts[context] ?? {}) };
  ctx[truth] = (ctx[truth] ?? 0) + 1;
  const wasRight = s.guess === truth;
  return {
    ...s,
    counts: { ...s.counts, [context]: ctx },
    tries: s.tries + 1,
    history: [...s.history, wasRight].slice(-HISTORY),
    phase: 'result',
    wasRight,
  };
}

export function createTrainer(lines: string[][], seed = 11): TrainerState {
  const vocab = [...new Set(lines.flat())];
  const empty = { vocab, lines, counts: {}, tries: 0, history: [], seed } as unknown as TrainerState;
  return withNewItem(empty);
}

/** "Check" when asking, "Next try" after a result. */
export function advance(s: TrainerState): TrainerState {
  return s.phase === 'ask' ? withCheck(s) : withNewItem(s);
}

/** Practise n times quickly, ending on a checked result. */
export function practise(s: TrainerState, n: number): TrainerState {
  let t = s.phase === 'result' ? withNewItem(s) : s;
  for (let i = 0; i < n; i++) t = withNewItem(withCheck(t));
  return withCheck(t);
}

export function resetTrainer(s: TrainerState): TrainerState {
  return createTrainer(s.lines);
}

/** Bars to show: the top 4 before the check, always including the real answer after it. */
export function barsToShow(s: TrainerState): string[] {
  const list = ranked(s.before).slice(0, 4).map(([w]) => w);
  if (s.phase === 'result' && !list.includes(s.item.truth)) list[3] = s.item.truth;
  return list;
}
