/**
 * Turn what a child types to Zhorai into a canvas action. v1 is simple keyword
 * matching that runs entirely on-device: the typed text is never stored or sent
 * anywhere (COPPA: compliance is architectural).
 *
 *  - Mentions a song / story / animation / teaching Zhorai → that menu choice.
 *  - Something generic ("do something with AI", "what can we do?") → show options.
 *  - Anything else → "I can't help with that", then show options.
 */

import type { MenuChoiceId } from '@/types/canvas';

export type ZhoraiIntent =
  | { kind: 'choice'; id: MenuChoiceId }
  | { kind: 'options' }
  | { kind: 'unknown' };

/** Checked in order, so "write a song" is a song, not a story. */
const CHOICE_PATTERNS: [MenuChoiceId, RegExp][] = [
  ['create-song', /\b(songs?|sing(ing)?|music(al)?|tunes?|melod(y|ies)|lyrics?|raps?|beats?)\b/],
  ['create-animation', /\b(animat(e|es|ed|ion|ions|ing)|cartoons?|movies?|videos?|films?)\b/],
  ['create-story', /\b(stor(y|ies)|tales?|books?|poems?|fairy ?tales?)\b/],
  ['teach-zhorai', /\b(teach(ing)?|learn(ing)?|lessons?|animals?|train(ing)?)\b/],
];

const GENERIC_PATTERN =
  /\b(ai|a\.i\.?|artificial intelligence|robots?|computers?|make|making|create|creating|build|building|something|anything|play|fun|ideas?|options?|help|what can|bored)\b/;

export function interpretRequest(raw: string): ZhoraiIntent {
  const text = raw.toLowerCase().trim();
  if (!text) return { kind: 'unknown' };
  for (const [id, pattern] of CHOICE_PATTERNS) {
    if (pattern.test(text)) return { kind: 'choice', id };
  }
  if (GENERIC_PATTERN.test(text)) return { kind: 'options' };
  return { kind: 'unknown' };
}
