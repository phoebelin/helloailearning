/**
 * Song Lab (PRD 0006) content data: the toy models' word tables, the example
 * songs they "learned" from, practice lines and example prompts.
 * Ported from tasks/reference/song-lab-reference.html.
 */

import type { ExampleSong, TopicId, Topic } from '@/types/song-lab';

/** Line-break token and end token used by the lyrics model. */
export const NEW_LINE = '\n';
export const END = '(end)';

export const TOPICS: Record<TopicId, Topic> = {
  dog: {
    label: 'your dog',
    pattern: /\b(dog|dogs|puppy|puppies|pup|pet)\b/,
    start: 'my:3 little:1.5 oh:1.2',
    tempo: 112,
    moods: ['happy', 'playful'],
    words: {
      my: 'dog:3 puppy:1.5 best:1.2',
      little: 'dog:2.5 puppy:2',
      oh: 'my:2.5',
      dog: 'runs:2.5 loves:2 barks:1.5',
      puppy: 'runs:2 barks:2',
      best: 'friend:3',
      friend: 'NL:3',
      runs: 'in:2.2 around:1.6 NL:1',
      barks: 'at:2.5 NL:1',
      loves: 'the:2 to:1.5',
      at: 'the:2.5 me:1.5',
      in: 'the:3',
      around: 'the:3',
      to: 'run:2.5 play:2',
      run: 'NL:2 around:1.5',
      play: 'NL:2 all:1',
      the: 'park:2.6 ball:1.8 sun:1.5',
      park: 'NL:3',
      sun: 'NL:3',
      ball: 'NL:3',
      me: 'NL:3',
      all: 'day:3',
      day: 'NL:3',
    },
  },
  ocean: {
    label: 'the ocean',
    pattern: /\b(ocean|sea|beach|waves?|fish|whales?|boat)\b/,
    start: 'the:2.5 waves:1.5 deep:1',
    tempo: 76,
    moods: ['calm', 'dreamy'],
    words: {
      the: 'waves:2.5 sea:2 fish:1.5 moon:1',
      waves: 'roll:2.5 crash:1.8 sing:1',
      sea: 'is:2 sings:1.5',
      fish: 'swim:2.5 dance:1.5',
      moon: 'shines:2.5',
      roll: 'in:2 NL:1.5',
      crash: 'on:2.5 NL:1',
      sing: 'to:2 NL:1.5',
      sings: 'to:2 NL:1.5',
      swim: 'in:2 NL:1.5',
      dance: 'in:2 NL:1.5',
      shines: 'on:2.5',
      is: 'blue:2.5 deep:2',
      blue: 'NL:3',
      deep: 'blue:2 sea:2 NL:1',
      in: 'the:3',
      on: 'the:3',
      to: 'me:2.5 the:1.5',
      me: 'NL:3',
    },
  },
  party: {
    label: 'a birthday party',
    pattern: /\b(birthday|party|cake|celebrat\w*)\b/,
    start: "happy:3 let's:1.8 today:1",
    tempo: 128,
    moods: ['happy', 'excited'],
    words: {
      happy: 'birthday:3.5 day:1',
      birthday: 'to:2.5 cake:1.5 NL:1',
      to: 'you:3',
      you: 'NL:3',
      "let's": 'dance:2.5 sing:2 play:1.5',
      dance: 'all:2 NL:1.5',
      sing: 'out:2 NL:1.5',
      play: 'all:2 NL:1.5',
      out: 'loud:3',
      loud: 'NL:3',
      all: 'night:2 day:2',
      night: 'NL:3',
      day: 'NL:3',
      today: 'is:3',
      is: 'your:2.5 the:1.5',
      your: 'day:3',
      the: 'cake:2 best:2',
      cake: 'NL:2 is:1.5',
      best: 'day:3',
    },
  },
  any: {
    label: 'anything (no topic it knows)',
    pattern: /$^/,
    start: 'we:2 the:1.8 i:1.5',
    tempo: 100,
    moods: ['happy', 'calm'],
    words: {
      we: 'sing:2.5 dance:2 play:1.5',
      i: 'love:2.5 sing:1.5',
      love: 'the:2 you:2',
      the: 'sun:2 day:2 song:1.5',
      sing: 'all:2 NL:1.5 together:1.5',
      dance: 'all:2 NL:1.5',
      play: 'all:2 NL:1.5',
      all: 'day:3',
      together: 'NL:3',
      day: 'NL:3',
      sun: 'NL:3',
      song: 'NL:3',
      you: 'NL:3',
    },
  },
};

export const EXAMPLE_PROMPTS = [
  'a happy song about my dog',
  'a calm song about the ocean',
  'a fast birthday party song with synth',
  'a slow sad piano song',
];

export const DEFAULT_PROMPT = EXAMPLE_PROMPTS[0];

/** The made-up training examples shown in the learning lane. */
export const EXAMPLE_SONGS: ExampleSong[] = [
  {
    title: 'Summer Road',
    description: 'Upbeat folk pop · acoustic guitar · warm female vocals',
    lyrics: ['Running down the summer road', 'Wind is singing as we go'],
    tempo: 118,
    voice: 'guitar',
    key: 'major',
    base: 523.25,
    melody: [0, 2, 4, 4, 5, 4, 2, 0, 2, 4, 7, 4, 2, 1, 0, 0],
    art: 'sun',
  },
  {
    title: 'Little Stars',
    description: 'Calm piano lullaby · soft vocals',
    lyrics: ['Close your eyes, the stars are near', "Hush now, little one, I'm here"],
    tempo: 70,
    voice: 'piano',
    key: 'major',
    base: 392,
    melody: [4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7, 4, 2, 0],
    art: 'moon',
  },
  {
    title: 'Jump Around',
    description: 'Energetic dance pop · synths · hand claps',
    lyrics: ['Turn it up and jump around', 'Feel the beat across the town'],
    tempo: 128,
    voice: 'synth',
    key: 'major',
    base: 523.25,
    melody: [0, 0, 7, 7, 5, 4, 5, 7, 0, 0, 7, 9, 7, 5, 4, 0],
    art: 'bars',
  },
  {
    title: 'Rainy Window',
    description: 'Slow ballad · piano and strings · minor key',
    lyrics: ['The window fogs, the evening falls', 'I hear the rain on empty halls'],
    tempo: 72,
    voice: 'piano',
    key: 'minor',
    base: 392,
    melody: [4, 3, 2, 0, 2, 4, 2, 1, 0, 1, 2, 4, 5, 4, 2, 0],
    art: 'rain',
  },
];

/** Lyric lines the word-guessing practice learns from. */
export const PRACTICE_WORD_LINES: string[][] = [
  'my dog runs in the park',
  'my best friend is my dog',
  'the waves roll in the sea',
  'the fish swim in the sea',
  'happy birthday to you',
  'we dance all night',
  'we sing all day',
  'my dog loves the ball',
  'the moon shines on the sea',
  "let's dance all night",
].map((s) => s.split(' '));

/** Songs written as codes for the code-guessing practice: first 8 notes of each example song. */
export const PRACTICE_CODE_LINES: string[][] = EXAMPLE_SONGS.map((s) => s.melody.slice(0, 8).map((d) => `c${d}`));

/** Number of audio codes the planner writes (20 codes × 0.2 s = 4 s). */
export const CODE_COUNT = 20;
/** Seconds per code (ACE-Step writes ~5 codes a second). */
export const CODE_SECONDS = 0.2;
/** Cleanup rounds (ACE-Step Turbo uses 8). */
export const ROUNDS = 8;
