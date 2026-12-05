/**
 * Types for Song Lab (PRD 0006): the "open it up" view for songs.
 * Two lanes: how the models learned (top) and making your song (bottom).
 */

// ---------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------

export type TopicId = 'dog' | 'ocean' | 'party' | 'any';
export type Speed = 'fast' | 'slow';
export type Mood = 'happy' | 'sad' | 'calm' | 'excited' | 'dreamy' | 'playful' | 'silly';
export type Instrument = 'piano' | 'guitar' | 'synth';
/** Synth voices: the three instruments plus a bare sine for melodies. */
export type Voice = Instrument | 'bare';
export type KeyMode = 'major' | 'minor';

/** What the toy prompt reader spotted in the prompt. */
export interface PromptIntent {
  topic: TopicId;
  speed?: Speed;
  mood?: Mood;
  instrument?: Instrument;
}

export interface Topic {
  /** Shown in "Lyrics about: …". */
  label: string;
  pattern: RegExp;
  /** Scores for the first word of a line, "word:score word:score". */
  start: string;
  tempo: number;
  moods: Mood[];
  /** Last word → next-word scores. `NL` means a line break. */
  words: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Lyrics model
// ---------------------------------------------------------------------------

/** One token: a word, a line break (`\n`) or the end marker. */
export type LyricToken = string;
/** [token, raw score] before softmax. */
export type Candidate = [LyricToken, number];
/** [token, probability] after softmax. */
export type Guess = [LyricToken, number];

// ---------------------------------------------------------------------------
// Planner
// ---------------------------------------------------------------------------

/** A spec value: `fromPrompt` true when the user asked for it, false when the planner guessed. */
export interface SpecField<T> {
  value: T;
  fromPrompt: boolean;
}

export interface SongSpec {
  tempo: SpecField<number>;
  mood: SpecField<Mood>;
  instrument: SpecField<Instrument>;
  key: SpecField<KeyMode>;
}

/** One audio code (a fifth of a second): a note starts, a note holds, or a rest. */
export interface AudioCode {
  kind: 'hit' | 'hold' | 'rest';
  /** Scale degree, 0 = tonic. -1 for rests. */
  degree: number;
}

export interface Note {
  start: number;
  dur: number;
  degree: number;
}

// ---------------------------------------------------------------------------
// Synth
// ---------------------------------------------------------------------------

export interface SynthOptions {
  notes: Note[];
  /** Seconds. */
  length: number;
  voice: Voice;
  key: KeyMode;
  /** Tonic frequency in Hz. */
  base: number;
  tempo?: number;
  bass?: boolean;
  seed?: number;
  /** Melody gain (0..1); lowered for early cleanup rounds. */
  melody?: number;
  /** Noise amount (0..1). */
  noise?: number;
  /** Moving-average window in samples; > 1 muffles. */
  blur?: number;
  /** Max random pitch wobble per note, in semitones. */
  detune?: number;
}

// ---------------------------------------------------------------------------
// Example songs (learning lane)
// ---------------------------------------------------------------------------

export type CoverArt = 'sun' | 'moon' | 'bars' | 'rain';

export interface ExampleSong {
  title: string;
  description: string;
  lyrics: [string, string];
  tempo: number;
  voice: Instrument;
  key: KeyMode;
  base: number;
  /** 16 scale degrees, one per half beat. */
  melody: number[];
  art: CoverArt;
}

// ---------------------------------------------------------------------------
// Practice trainer
// ---------------------------------------------------------------------------

export interface TrainerItem {
  line: string[];
  /** Index of the hidden token. */
  pos: number;
  context: string;
  truth: string;
}

export interface TrainerState {
  vocab: string[];
  lines: string[][];
  /** context → next token → times seen. */
  counts: Record<string, Record<string, number>>;
  tries: number;
  /** Last 10 results, oldest first. */
  history: boolean[];
  item: TrainerItem;
  phase: 'ask' | 'result';
  /** Probabilities for the current context before the check. */
  before: Record<string, number>;
  guess: string;
  wasRight: boolean;
  seed: number;
}

// ---------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------

export type MakingCardId = 'prompt' | 'lyrics' | 'planner' | 'diffusion' | 'decoder' | 'song';
export type LearningCardId = 'examples' | 'learnWords' | 'learnSlices' | 'learnCodes' | 'learnCleanup' | 'learnCompress';
export type SongLabCardId = MakingCardId | LearningCardId;
