/**
 * Song Lab (PRD 0006) copy. Text addresses the child by default; keep plain,
 * real terms. Every card's `simplified` line says what the toy leaves out.
 */

import type { LearningCardId, MakingCardId, SongLabCardId } from '@/types/song-lab';

export interface CardCopy {
  kicker: string;
  badge?: string;
  title: string;
  say: string;
  /** Small line in the card footer. */
  foot?: string;
  /** Extra lines revealed by "More". */
  more?: string[];
  /** "Simplified: …" line revealed by "More". */
  simplified?: string;
}

export const SONG_LAB_HEADER = {
  title: 'How a song gets made',
  intro:
    'Bottom: what happens every time you make a song. Top: how each model learned, long before. Every card is something to try. Turn your sound on.',
  watch: 'Watch a song get made',
  hideLearning: 'Hide how they learned',
  showLearning: 'Show how they learned',
  footer:
    'The structure follows ACE-Step 1.5, an open-source music model with a published design: a planner (language model), a diffusion model and an autoencoder. The lyrics model is a separate language model. Every toy here is a simplified version; each card’s “More” says how.',
};

export const LANE_COPY = {
  learn: { title: 'How the models learned', sub: 'Before any song. Trial and error on lots of examples.' },
  make: { title: 'Making your song', sub: 'Every time, in seconds. What the models learned stays fixed.' },
};

export const MORE_LABEL = { closed: 'More ▾', open: 'Less ▴' };
export const HOW_IT_LEARNED = 'How it learned';

export const CARD_COPY: Record<SongLabCardId, CardCopy> = {
  // ---------------- Learning lane ----------------
  examples: {
    kicker: 'Training data',
    title: 'Example songs',
    say: 'The models learned from songs like these: the music, a description, and the lyrics.',
    foot: 'Made-up examples. Real models learn from very large collections.',
    more: ['The models only know music like their examples. Sounds they never heard (a dog bark, a car horn) they handle badly.'],
    simplified: 'these four songs are played by a simple synthesizer, not real recordings.',
  },
  learnWords: {
    kicker: 'Language model',
    badge: 'trained separately',
    title: 'Learning to guess words',
    say: 'Hide a word from a real lyric. The model guesses. Then it checks the real word and adjusts.',
    foot: 'Real models: billions of tries.',
    more: ['Every check nudges its guesses: the real word gets a bit more likely next time, the others a bit less.'],
    simplified: 'this toy only looks at the word right before the blank. Real models read the whole line.',
  },
  learnSlices: {
    kicker: 'Audio codes',
    badge: 'learned 2nd',
    title: 'Turning songs into codes',
    say: 'Cut a song into fifth-of-a-second slices. Slices that sound alike get the same code number.',
    more: ['The real model has about 64,000 different codes. Nobody chose what they mean: the computer worked them out while learning.'],
    simplified: 'these codes only track pitch and whether a note starts. Real codes also carry rhythm and some sound colour.',
  },
  learnCodes: {
    kicker: 'Language model',
    badge: 'learned 3rd',
    title: 'Learning to guess codes',
    say: 'The same practice as words, with songs written as codes. Hide a code, guess, check, adjust.',
    foot: 'Real models: millions of songs.',
    simplified: 'this toy only looks at the code right before the blank.',
  },
  learnCleanup: {
    kicker: 'Diffusion model',
    badge: 'learned 3rd',
    title: 'Learning to clean up noise',
    say: 'Take a real song’s grid. Add noise. The model tries to clean it. Compare with the real one: red squares are its mistakes.',
    more: ['It practises with every amount of noise, from a sprinkle to pure static. That’s how it can later start from pure static and still make a song.'],
    simplified: 'real training takes millions of tries over weeks.',
  },
  learnCompress: {
    kicker: 'Autoencoder',
    badge: 'learned 1st',
    title: 'Learning to compress sound',
    say: 'Squeeze a song into a small grid, unpack it, and compare the copy with the original. Red shows where they differ.',
    more: ['It has two halves. The encoder squeezes; the decoder unpacks. Only the decoder is used when making your song.'],
    simplified: 'real training takes millions of tiny adjustments.',
  },

  // ---------------- Making lane ----------------
  prompt: {
    kicker: 'You',
    title: 'Your prompt',
    say: 'Describe the song you want.',
    foot: 'Changes every card to the right.',
    simplified: 'this toy only spots a few words (topics like dog, ocean or party; speed; mood; instruments). A real model reads any wording.',
  },
  lyrics: {
    kicker: 'Language model',
    title: 'Lyrics model',
    say: 'Writes the words one at a time. The bars are its guesses for the next word.',
    more: ['It doesn’t always take the top guess. It rolls a weighted die, so the same prompt gives different words each time.'],
    simplified: 'this model only looks at the last word. Real ones read everything so far.',
  },
  planner: {
    kicker: 'Language model',
    title: 'Planner',
    say: 'First fills in the settings: yours if you gave them, guesses if not. Then writes the tune as codes, one at a time.',
    more: ['Each code is one fifth of a second of the tune. The real planner picks each one from about 64,000 codes, rolling a weighted die like the lyrics model.'],
    simplified: 'codes can’t be played directly. “Hear the tune” plays the bare melody they stand for.',
  },
  diffusion: {
    kicker: 'Diffusion model',
    title: 'Diffusion model',
    say: 'Starts from static and cleans it up in 8 rounds, following the codes and the lyrics. Each round, the tune gets clearer.',
    more: [
      'Early rounds: mostly static, with a wobbly, blurry hint of the tune. Middle rounds: the tune, muffled and a bit off. Last round: clean.',
      'It doesn’t make sound yet. It makes a grid: a squished description of sound (the real one is 64 numbers per frame, 25 frames a second).',
    ],
    simplified: 'the in-between sounds here are made by blurring and adding noise to the finished song. Real half-cleaned rounds sound different.',
  },
  decoder: {
    kicker: 'Autoencoder, second half',
    title: 'Decoder',
    say: 'Unpacks the grid into sound: thousands of numbers a second, telling the speaker how to move.',
    more: ['Without the decoder, the grid’s numbers are just a buzz. Only the decoder knows how to read them.'],
    simplified: 'this toy makes 22,050 numbers a second in one channel. The real decoder makes 48,000 a second for each of two channels (stereo).',
  },
  song: {
    kicker: 'Result',
    title: 'Your song',
    say: 'Everything to the left, put together.',
    foot: 'Change your prompt and play again.',
    simplified: 'this song is a simple synthesizer playing the planner’s tune. There’s no singing voice; the words light up in time instead.',
  },
};

/** Which learning card a making card's "How it learned" jumps to. */
export const LEARNED_FROM: Partial<Record<MakingCardId, LearningCardId>> = {
  lyrics: 'learnWords',
  planner: 'learnCodes',
  diffusion: 'learnCleanup',
  decoder: 'learnCompress',
};

/** Bottom-lane arrows and what travels on them. */
export const EDGES: [MakingCardId, MakingCardId, string][] = [
  ['prompt', 'lyrics', 'your prompt'],
  ['lyrics', 'planner', 'lyrics'],
  ['planner', 'diffusion', 'codes'],
  ['diffusion', 'decoder', 'the grid'],
  ['decoder', 'song', 'sound'],
];

/** Dotted arrows from a learning card down to the making card it trained. */
export const DROPS: [LearningCardId, MakingCardId, string][] = [
  ['learnWords', 'lyrics', 'fixed after learning'],
  ['learnCodes', 'planner', 'fixed after learning'],
  ['learnCleanup', 'diffusion', 'fixed after learning'],
  ['learnCompress', 'decoder', 'decoder half, fixed after learning'],
];

export const LYRICS_ROUTE_LABEL = 'the lyrics, checked every cleanup round';

/** Status lines for "Watch a song get made". */
export const WATCH_STEPS: [MakingCardId, string][] = [
  ['prompt', 'You described the song you want.'],
  ['lyrics', 'The lyrics model writes the words, one guess at a time.'],
  ['planner', 'The planner fills in the settings, then writes the tune as codes.'],
  ['diffusion', 'The diffusion model cleans static into a grid, checking the codes and lyrics each round.'],
  ['decoder', 'The decoder unpacks the grid into sound.'],
  ['song', 'Your song is ready. Press play.'],
];

export const PROMPT_COPY = {
  label: 'Prompt',
  pickedUp: 'The models picked up:',
  lyricsAbout: 'Lyrics about:',
  speed: 'speed:',
  mood: 'mood:',
  instrument: 'instrument:',
  examplesLabel: 'Example prompts',
};

export const LYRICS_COPY = {
  surprise: 'Surprise',
  surpriseLevels: { safe: 'Safe', normal: 'Normal', wild: 'Wild' },
  letItPick: 'Let it pick',
  writeRest: 'Write the rest',
  startOver: 'Start over',
  newLine: 'new line',
  theEnd: 'the end',
  finished: 'It guessed “the end.”',
  barsLabel: 'Its top guesses for the next word. Pick one.',
};

export const PLANNER_COPY = {
  tempo: 'Tempo',
  tempoUnit: 'beats a minute',
  mood: 'Mood',
  instrument: 'Instrument',
  key: 'Key',
  fromPrompt: 'from your prompt',
  guessed: 'guessed',
  writeTune: 'Write the tune',
  hearTune: 'Hear the tune',
  guessAgain: 'Guess again',
  codesLabel: 'The tune as audio codes. Tap one to hear its slice.',
};

export const DIFFUSION_COPY = {
  round: 'Round',
  staticLabel: 'static',
  listen: 'Listen as it cleans',
  hearStatic: 'Hear the static',
  hearRound: (n: number) => `Hear round ${n}`,
  dice: 'New dice roll',
  gridLabel: 'The grid going from static to clean',
};

export const DECODER_COPY = {
  zoom: 'Zoom in',
  playDecoded: 'Play decoded',
  playRaw: 'Play the grid without decoding',
  waveLabel: 'Waveform of the song',
  summary: (n: number, sec: number) => `${n.toLocaleString()} numbers in ${sec.toFixed(1)} seconds. Zoom in to read them.`,
};

export const SONG_COPY = {
  play: 'Play your song',
  stop: 'Stop',
  noLyrics: 'Write some lyrics first.',
  progressLabel: 'Playback progress',
};

export const TRAINER_COPY = {
  check: 'Check',
  next: 'Next try',
  practise20: 'Practise ×20',
  reset: 'Reset',
  itsGuess: 'its guess',
  real: 'real',
  lastTen: 'Last 10 tries:',
  right: (n: number, of: number) => `${n} of ${of} right`,
  tries: (n: number) => `${n} ${n === 1 ? 'try' : 'tries'} so far.`,
  allEqual: 'It hasn’t learned anything about this yet, so all its guesses are equal. It just picks one:',
  longestBar: 'Its guess is the longest bar:',
  pressCheck: (unit: string) => `Press Check to see the real ${unit}.`,
  rightVerdict: 'Right! It guessed',
  rightDetail: (from: number, to: number) => `Its guess gets a little stronger: ${from}% → ${to}%. The dashed outline shows the old bar.`,
  wrongVerdict: (unit: string) => `but the real ${unit} is`,
  wrongDetail: (from: number, to: number) => `goes up from ${from}% to ${to}%. The dashed outline shows the old bar.`,
};

export const SLICES_COPY = {
  giveCodes: 'Give each slice a code',
  undo: 'Undo',
  tapToHear: 'Tap a slice to hear it.',
  twins: 'Same colour = same code. Tap one to find its twins.',
};

export const CLEANUP_COPY = {
  steps: ['1 Real', '2 Add noise', '3 It cleans', '4 Compare', '5 Adjust'],
  panels: ['Real', 'Noise added', 'Its cleanup'],
  panelLabels: ['Real grid', 'With noise added', 'Its cleanup, mistakes outlined in red'],
  noise: 'Noise to add',
  match: 'Matches the real one',
  once: 'Practise once',
  hundred: 'Practise ×100',
  reset: 'Reset',
  status: (tries: number, misses: number) => `${tries} tries. ${misses} red squares (mistakes).`,
};

export const COMPRESS_COPY = {
  legend: { original: 'Original', copy: 'Its copy', diff: 'Difference' },
  match: 'Copy matches',
  once: 'Practise once',
  hundred: 'Practise ×100',
  reset: 'Reset',
  hearOriginal: 'Hear original',
  hearCopy: 'Hear its copy',
  bark: 'Try a dog bark',
  backToMusic: 'Back to music',
  canvasLabel: 'Original sound in grey, its unpacked copy in green, differences in red',
  status: (tries: number, bark: boolean) =>
    `${tries} tries.${bark ? ' It never practised on barks, so its copy stays poor.' : ''}`,
};

export const EMBED_COPY = {
  close: 'Close Song Lab',
  openedFrom: (title: string) => `Opened from your song “${title}”. These are simplified toy models running on its prompt, not the real ones that made it.`,
  forGrownUps: 'For grown-ups:',
};
