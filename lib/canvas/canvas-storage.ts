/**
 * Canvas persistence (PRD 0005 §3).
 *
 * v1 has no accounts: one canvas per browser, saved in localStorage. Everything
 * goes through the `CanvasStore` interface so it can move to a backend later
 * without touching the context or components.
 *
 * Song audio is NOT stored here (too big for localStorage) — see audio-store.ts.
 */

import type { CanvasCard, CanvasState, LessonCard, SongLabCard, StoryCard, Viewport } from '@/types/canvas';
import { isLessonId } from '@/lib/data/lessons';
import { FRIENDLY_ERRORS, STORY_ERRORS } from '@/lib/data/canvas-content';

export const CANVAS_STORAGE_KEY = 'hal-canvas-v1';

export const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 };
/** The usual zoom-out limit; it goes further only as far as needed to show every card. */
export const MIN_ZOOM = 0.25;
/** Hard floor (a canvas spread very wide can need this to fit on screen). */
export const ABSOLUTE_MIN_ZOOM = 0.002;
export const MAX_ZOOM = 2.5;

export function createEmptyCanvasState(): CanvasState {
  return {
    version: 1,
    cards: [],
    viewport: { ...DEFAULT_VIEWPORT },
    hasOnboarded: false,
    menuMode: 'create',
    messages: [],
  };
}

export interface CanvasStore {
  load(): CanvasState;
  save(state: CanvasState): void;
  clear(): void;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(ABSOLUTE_MIN_ZOOM, zoom));
}

/**
 * A generation that was in flight when the page closed can't resume (the
 * request died with the page). Turn it back into an editable input card.
 */
function sanitizeCard(card: CanvasCard): CanvasCard {
  if (card.kind === 'song' && card.data.status === 'generating') {
    return {
      ...card,
      data: { ...card.data, status: 'error', stage: undefined, error: FRIENDLY_ERRORS.interrupted },
    };
  }
  if (card.kind === 'story' && card.data.status === 'writing') {
    const hasPages = card.data.pages.length > 0;
    return {
      ...card,
      data: { ...card.data, status: hasPages ? 'ready' : 'error', error: STORY_ERRORS.interrupted },
    };
  }
  return card;
}

function isValidCard(card: unknown): card is CanvasCard {
  if (!card || typeof card !== 'object') return false;
  const c = card as Partial<CanvasCard>;
  return (
    typeof c.id === 'string' &&
    (c.kind === 'song' ||
      (c.kind === 'story' && Array.isArray((c as Partial<StoryCard>).data?.pages)) ||
      (c.kind === 'lesson' && isLessonId((c as Partial<LessonCard>).lessonId)) ||
      (c.kind === 'songLab' &&
        typeof (c as Partial<SongLabCard>).songCardId === 'string' &&
        typeof (c as Partial<SongLabCard>).prompt === 'string')) &&
    isFiniteNumber(c.x) &&
    isFiniteNumber(c.y)
  );
}

/** Parse untrusted JSON into a valid CanvasState, falling back to defaults. */
export function parseCanvasState(raw: string | null): CanvasState {
  const empty = createEmptyCanvasState();
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as Partial<CanvasState>;
    if (!parsed || parsed.version !== 1) return empty;

    const vp = parsed.viewport;
    const viewport: Viewport =
      vp && isFiniteNumber(vp.x) && isFiniteNumber(vp.y) && isFiniteNumber(vp.zoom)
        ? { x: vp.x, y: vp.y, zoom: clampZoom(vp.zoom) }
        : empty.viewport;

    return {
      version: 1,
      cards: Array.isArray(parsed.cards) ? parsed.cards.filter(isValidCard).map(sanitizeCard) : [],
      viewport,
      hasOnboarded: parsed.hasOnboarded === true,
      menuMode: parsed.menuMode === 'teach' ? 'teach' : 'create',
      messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-100) : [],
    };
  } catch {
    return empty;
  }
}

export const localCanvasStore: CanvasStore = {
  load() {
    if (typeof window === 'undefined') return createEmptyCanvasState();
    try {
      return parseCanvasState(window.localStorage.getItem(CANVAS_STORAGE_KEY));
    } catch {
      return createEmptyCanvasState();
    }
  },
  save(state) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CANVAS_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Canvas: failed to save state', error instanceof Error ? error.message : error);
    }
  },
  clear() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(CANVAS_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  },
};
