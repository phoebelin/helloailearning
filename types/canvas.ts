/**
 * Types for the Canvas (PRD 0005): an infinite board where families make things
 * with AI (songs) and teach AIs (lessons), with Zhorai as the guide.
 */

export interface Point {
  x: number;
  y: number;
}

/** Pan offset (screen px) + zoom factor of the board. */
export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

import type { LessonId } from '@/lib/data/lessons';

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export type MenuMode = 'create' | 'teach';

export type MenuChoiceId = 'create-song' | 'create-story' | 'create-animation' | 'teach-zhorai';

export interface MenuChoice {
  id: MenuChoiceId;
  mode: MenuMode;
  /** Title shown on the menu and on the card it creates. */
  title: string;
  description: string;
  isComingSoon?: boolean;
}

// ---------------------------------------------------------------------------
// Songs
// ---------------------------------------------------------------------------

export type SongInputMode = 'prompt' | 'lyrics';

export type MusicProviderId = 'elevenlabs' | 'ace-step' | 'mock';
export type LyricsProviderId = 'openai' | 'mock';

/** One generated token with the model's alternatives (for the future "next-word guesses" layer). */
export interface TokenLogprob {
  token: string;
  logprob: number;
  top: { token: string; logprob: number }[];
}

export type SongStage = 'lyrics' | 'music';

export type SongStatus = 'input' | 'generating' | 'ready' | 'error';

/**
 * Everything needed to reproduce and "open up" a song later. The open-it-up
 * layers will read all of this, so store it even though v1 shows little of it.
 */
export interface SongRecord {
  id: string;
  title: string;
  /** What the user typed in "describe it" mode (empty for own-lyrics mode). */
  prompt: string;
  lyrics: string;
  lyricsSource: 'llm' | 'user';
  lyricsProvider?: LyricsProviderId;
  lyricsModel?: string;
  logprobs?: TokenLogprob[] | null;
  /** The exact style prompt sent to the music API. */
  stylePrompt: string;
  /** The exact full request text the music provider received (style + lyrics as sent). */
  musicPromptSent: string;
  provider: MusicProviderId;
  providerParams: Record<string, string | number | boolean | null>;
  /** Key in the IndexedDB audio store. */
  audioKey: string;
  mimeType: string;
  durationSec?: number;
  createdAt: number;
}

export interface SongCardData {
  inputMode: SongInputMode;
  prompt: string;
  lyricsInput: string;
  styleInput: string;
  status: SongStatus;
  stage?: SongStage;
  /** True when lyrics came from the user and the LLM step was skipped. */
  skippedLyrics?: boolean;
  error?: string;
  song?: SongRecord;
}

// ---------------------------------------------------------------------------
// Stories (written one picture-book page at a time)
// ---------------------------------------------------------------------------

export type StoryProviderId = 'openai' | 'mock';

export interface StoryPage {
  id: string;
  text: string;
  /** 'llm' = written by the AI and untouched; 'edited' = the family changed it. */
  source: 'llm' | 'edited';
  /** The AI wrote this as the ending; no page comes after it. */
  isLastPage?: boolean;
  provider?: StoryProviderId;
  model?: string;
  /** Per-token alternatives, kept for a future "next-word guesses" layer. */
  logprobs?: TokenLogprob[] | null;
  createdAt: number;
}

export type StoryStatus = 'input' | 'writing' | 'ready' | 'error';

export interface StoryCardData {
  prompt: string;
  status: StoryStatus;
  pages: StoryPage[];
  /** Page currently shown. */
  pageIndex: number;
  /** Error from the last page request, shown on the card. */
  error?: string;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

interface BaseCard {
  id: string;
  x: number;
  y: number;
  createdAt: number;
}

export interface SongCard extends BaseCard {
  kind: 'song';
  title: string;
  data: SongCardData;
}

export interface LessonCard extends BaseCard {
  kind: 'lesson';
  title: string;
  /** Key into the lesson library (lib/data/lessons.ts); title/image/progress come from there. */
  lessonId: LessonId;
}

export interface StoryCard extends BaseCard {
  kind: 'story';
  title: string;
  data: StoryCardData;
}

/** Song Lab opened from a song's lightbulb (PRD 0006): its cards laid out on the canvas as one group. */
export interface SongLabCard extends BaseCard {
  kind: 'songLab';
  title: string;
  /** The song card it was opened from. */
  songCardId: string;
  /** Seed for Song Lab's prompt card (the song's prompt, or its style for own-lyrics songs). */
  prompt: string;
}

export type CanvasCard = SongCard | LessonCard | StoryCard | SongLabCard;

// ---------------------------------------------------------------------------
// Zhorai side panel
// ---------------------------------------------------------------------------

export type ZhoraiAudience = 'child' | 'parent';

export interface ZhoraiLine {
  audience: ZhoraiAudience;
  text: string;
}

export type ZhoraiEvent =
  | 'welcome'
  | 'song-started'
  | 'song-ready'
  | 'song-error'
  | 'story-started'
  | 'story-error'
  | 'lesson-opened'
  | 'lesson-completed';

export interface ZhoraiMessage extends ZhoraiLine {
  id: string;
  event: ZhoraiEvent;
  createdAt: number;
}

// ---------------------------------------------------------------------------
// Whole-canvas persisted state
// ---------------------------------------------------------------------------

export interface CanvasState {
  version: 1;
  cards: CanvasCard[];
  viewport: Viewport;
  /** True once the first-visit greeting has played. */
  hasOnboarded: boolean;
  menuMode: MenuMode;
  messages: ZhoraiMessage[];
}
