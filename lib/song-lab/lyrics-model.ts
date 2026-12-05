/**
 * Toy lyrics model: a next-word table per topic. It scores possible next
 * words, turns scores into chances with a softmax (temperature = "Surprise"),
 * and rolls a weighted die. Only the last word matters (a real model reads
 * everything so far).
 */

import { END, NEW_LINE, TOPICS } from '@/lib/data/song-lab-data';
import type { Candidate, Guess, LyricToken, TopicId } from '@/types/song-lab';
import type { Rng } from './rng';

const MAX_TOKENS = 24;
const MAX_LINES = 3;

/** "my:3 little:1.5 NL:1" → [["my",3],["little",1.5],["\n",1]] */
export function parseScores(spec: string): Candidate[] {
  return spec
    .split(' ')
    .filter(Boolean)
    .map((part) => {
      const i = part.lastIndexOf(':');
      const word = part.slice(0, i);
      return [word === 'NL' ? NEW_LINE : word, Number(part.slice(i + 1))];
    });
}

/** Raw scores for the next token. Empty once the lyrics have ended. */
export function candidates(tokens: LyricToken[], topic: TopicId): Candidate[] {
  const last = tokens.length ? tokens[tokens.length - 1] : null;
  if (last === END) return [];
  const lines = tokens.filter((t) => t === NEW_LINE).length;
  if (tokens.length >= MAX_TOKENS || (last === NEW_LINE && lines >= MAX_LINES)) return [[END, 9]];
  const t = TOPICS[topic];
  const atLineStart = last === null || last === NEW_LINE;
  const c = parseScores(atLineStart ? t.start : t.words[last] ?? 'NL:3');
  // After a line break, ending gets likelier the more lines there are.
  if (last === NEW_LINE) c.push([END, -2 + 1.6 * lines]);
  return c;
}

/** Scores → probabilities, highest first. Higher temperature flattens the chances. */
export function softmax(c: Candidate[], temperature: number): Guess[] {
  const e = c.map(([, s]) => Math.exp(s / temperature));
  const z = e.reduce((a, b) => a + b, 0);
  return c.map(([w], i) => [w, e[i] / z] as Guess).sort((a, b) => b[1] - a[1]);
}

/** Roll a weighted die over the guesses. */
export function sample(c: Candidate[], temperature: number, rng: Rng = Math.random): LyricToken {
  const p = softmax(c, temperature);
  let x = rng();
  for (const [w, q] of p) {
    if ((x -= q) <= 0) return w;
  }
  return p[0][0];
}

/** Write a whole lyric from scratch. */
export function writeLyrics(topic: TopicId, temperature: number, rng: Rng): LyricToken[] {
  const tokens: LyricToken[] = [];
  for (let c = candidates(tokens, topic); c.length; c = candidates(tokens, topic)) {
    tokens.push(sample(c, temperature, rng));
  }
  return tokens;
}

/** Just the words (no line breaks or end marker). */
export function lyricWords(tokens: LyricToken[]): string[] {
  return tokens.filter((w) => w !== NEW_LINE && w !== END);
}

/** Lines of words, first word capitalised. */
export function lyricLines(tokens: LyricToken[]): string[][] {
  const lines: string[][] = [[]];
  for (const t of tokens) {
    if (t === END) break;
    if (t === NEW_LINE) lines.push([]);
    else lines[lines.length - 1].push(t);
  }
  return lines.map((l) => l.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w)));
}

export type SurpriseLevel = 'safe' | 'normal' | 'wild';
export function surpriseLevel(temperature: number): SurpriseLevel {
  return temperature < 0.7 ? 'safe' : temperature > 1.6 ? 'wild' : 'normal';
}
