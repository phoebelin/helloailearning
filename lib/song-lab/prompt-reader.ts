/**
 * Toy prompt reader: spots a topic, a speed, a mood and an instrument from a
 * few known words. A real model reads any wording; this one only matches words.
 */

import { TOPICS } from '@/lib/data/song-lab-data';
import type { Instrument, Mood, PromptIntent, TopicId } from '@/types/song-lab';

const SPEEDS: [PromptIntent['speed'], RegExp][] = [
  ['fast', /\b(fast|quick|speedy|upbeat)\b/],
  ['slow', /\b(slow|slowly|gentle)\b/],
];
const MOOD_RE = /\b(happy|sad|calm|excited|dreamy|playful|silly)\b/;
const INSTRUMENT_RE = /\b(piano|guitar|synth|synths)\b/;

export function readPrompt(prompt: string): PromptIntent {
  const text = prompt.toLowerCase();
  const topic = (Object.keys(TOPICS) as TopicId[]).find((k) => TOPICS[k].pattern.test(text)) ?? 'any';
  const intent: PromptIntent = { topic };
  const speed = SPEEDS.find(([, re]) => re.test(text));
  if (speed) intent.speed = speed[0];
  const mood = text.match(MOOD_RE);
  if (mood) intent.mood = mood[1] as Mood;
  const inst = text.match(INSTRUMENT_RE);
  if (inst) intent.instrument = inst[1].replace(/s$/, '') as Instrument;
  return intent;
}
