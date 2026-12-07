/**
 * Pure logic behind the landing page demos (PRD 0007). Kept out of the
 * components so it can be unit tested; content lives in lib/data/landing-content.
 */

import { END, NEW_LINE } from '@/lib/data/song-lab-data';
import {
  END_LABEL,
  NEW_LINE_LABEL,
  PARENT_PROMPTS,
  ZHORAI_ANSWERS,
  type FactId,
} from '@/lib/data/landing-content';
import type { LyricToken } from '@/types/song-lab';

// ---------------------------------------------------------------------------
// Song Lab guesses + parent prompt
// ---------------------------------------------------------------------------

/** How a token reads on a guess bar: words as-is, the two special tokens in words. */
export function guessLabel(token: LyricToken): string {
  if (token === NEW_LINE) return NEW_LINE_LABEL;
  if (token === END) return END_LABEL;
  return token;
}

/** The special tokens are shown in italics so kids see they aren't words. */
export function isSpecialToken(token: LyricToken): boolean {
  return token === NEW_LINE || token === END;
}

export type ParentPhase = 'start' | 'writing' | 'ended';

/** Before the first word → start; once the lyric has ended → ended; otherwise writing. */
export function parentPhase(tokenCount: number, ended: boolean): ParentPhase {
  if (ended) return 'ended';
  return tokenCount > 0 ? 'writing' : 'start';
}

/** The "Ask them now" question + hint for a phase. `topGuess` fills the writing question. */
export function parentPrompt(phase: ParentPhase, topGuess: LyricToken | null): { question: string; hint: string } {
  const p = PARENT_PROMPTS[phase];
  if (phase !== 'writing') return { question: p.question, hint: p.hint };
  const word = topGuess === null ? '' : guessLabel(topGuess);
  return { question: p.question.replace('{word}', word), hint: p.hint };
}

// ---------------------------------------------------------------------------
// Zhorai
// ---------------------------------------------------------------------------

export type ZhoraiOutcome = keyof typeof ZHORAI_ANSWERS;

/**
 * "Is a dolphin a fish?" Zhorai answers only from what it was taught:
 * taught about dolphins → right; taught other things → a wrong guess by
 * analogy; taught nothing → it doesn't know.
 */
export function zhoraiOutcome(taught: Iterable<FactId>): ZhoraiOutcome {
  const facts = new Set(taught);
  if (facts.has('dolphin')) return 'taught';
  return facts.size > 0 ? 'guessed' : 'empty';
}

export function zhoraiAnswer(taught: Iterable<FactId>): { answer: string; note: string } {
  return ZHORAI_ANSWERS[zhoraiOutcome(taught)];
}
