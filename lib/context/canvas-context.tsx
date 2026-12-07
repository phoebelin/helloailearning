'use client';

/**
 * Canvas state (PRD 0005). One provider holds every card, the viewport, the
 * onboarding flag, Zhorai's side-panel messages and song generation. Components
 * stay presentational and talk to this context only.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  CanvasCard,
  CanvasState,
  Point,
  LessonCard,
  MenuChoiceId,
  MenuMode,
  SongCard,
  SongCardData,
  SongLabCard,
  SongRecord,
  StoryCard,
  StoryCardData,
  StoryPage,
  Viewport,
  ZhoraiEvent,
  ZhoraiMessage,
} from '@/types/canvas';
import {
  createEmptyCanvasState,
  localCanvasStore,
  MAX_ZOOM,
  MIN_ZOOM,
  ABSOLUTE_MIN_ZOOM,
  type CanvasStore,
} from '@/lib/canvas/canvas-storage';
import { cardRects, CARD_SIZE, findFreeSpot, boundsOf, zoomToSeeAll, placeNewCard, viewportToReveal, type Rect, type Size } from '@/lib/canvas/placement';
import { base64ToBlob, clearAllAudio, deleteAudio, putAudio } from '@/lib/canvas/audio-store';
import { FRIENDLY_ERRORS, MENU_CHOICES, STORY_ERRORS, ZHORAI_LINES } from '@/lib/data/canvas-content';
import { LESSONS, type LessonId } from '@/lib/data/lessons';

const SAVE_DEBOUNCE_MS = 300;
const FOCUS_MS = 650;

/** Ease in and out (slow start, slow finish). */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A rectangle in board screen pixels (relative to the board's top-left). */
export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function uid(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

interface ApiErrorBody {
  error?: string;
  code?: 'moderation' | 'rate_limited' | 'invalid' | 'provider' | 'forbidden';
}

interface ErrorCopy {
  moderation: string;
  rateLimited: string;
  generic: string;
}

function friendlyError(status: number, body: ApiErrorBody | null, copy: ErrorCopy): string {
  if (body?.code === 'moderation') return copy.moderation;
  if (status === 429 || body?.code === 'rate_limited') return copy.rateLimited;
  return copy.generic;
}

async function postJson<T>(url: string, payload: unknown, copy: ErrorCopy = FRIENDLY_ERRORS): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(FRIENDLY_ERRORS.network);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) throw new Error(friendlyError(res.status, body as ApiErrorBody | null, copy));
  return body as T;
}

export interface LyricsResponse {
  title: string;
  lyrics: string;
  stylePrompt: string;
  logprobs: SongRecord['logprobs'];
  provider: SongRecord['lyricsProvider'];
  model: string;
}

export interface GenerateResponse {
  audioBase64: string;
  mimeType: string;
  provider: SongRecord['provider'];
  providerParams: SongRecord['providerParams'];
  stylePrompt: string;
  musicPromptSent: string;
  durationSec?: number;
}

export interface StoryPageResponse {
  title?: string;
  text: string;
  isLastPage: boolean;
  logprobs: StoryPage['logprobs'];
  provider: StoryPage['provider'];
  model: string;
}

const STORY_ERROR_COPY: ErrorCopy = {
  moderation: STORY_ERRORS.moderation,
  rateLimited: 'We’ve written a lot of pages! Let’s take a short break and try again in a few minutes.',
  generic: STORY_ERRORS.generic,
};

interface CanvasContextValue {
  isHydrated: boolean;
  cards: CanvasCard[];
  viewport: Viewport;
  hasOnboarded: boolean;
  menuMode: MenuMode;
  messages: ZhoraiMessage[];
  unreadCount: number;
  isPanelOpen: boolean;
  expandedCardId: string | null;

  setBoardSize: (size: { width: number; height: number }) => void;
  setViewport: (vp: Viewport | ((prev: Viewport) => Viewport)) => void;
  zoomBy: (factor: number, anchor?: { x: number; y: number }) => void;
  resetView: () => void;
  moveCard: (id: string, x: number, y: number) => void;
  bringToFront: (id: string) => void;
  removeCard: (id: string) => void;
  completeOnboarding: () => void;
  setMenuMode: (mode: MenuMode) => void;
  chooseMenuItem: (id: MenuChoiceId) => void;
  /** Add (or focus the existing) card for a lesson; `expand` also opens it. */
  openLesson: (lessonId: LessonId, opts?: { expand?: boolean }) => void;
  updateSongInput: (id: string, patch: Partial<Pick<SongCardData, 'inputMode' | 'prompt' | 'lyricsInput' | 'styleInput'>>) => void;
  generateSong: (id: string) => Promise<void>;
  updateStoryPrompt: (id: string, prompt: string) => void;
  /** Write page 1, or retry the page that just failed. */
  writeNextStoryPage: (id: string) => Promise<void>;
  /** Move one page forward/back. Going past the last written page writes a new one on the spot. */
  turnStoryPage: (id: string, delta: 1 | -1) => void;
  /** Replace a page's text with the family's own words. Later pages are kept. */
  editStoryPage: (id: string, pageIndex: number, text: string) => void;
  expandCard: (id: string) => void;
  collapseCard: () => void;
  /** Lay a song's Song Lab cards out on the canvas (or focus the existing group). */
  openSongLab: (songCardId: string) => void;
  /** Song Lab group waiting to be aligned beside its song and focused, once it has rendered. */
  pendingSongLabFocus: { id: string; align: boolean } | null;
  clearSongLabFocus: () => void;
  /**
   * Ease the view so a rectangle (in board screen pixels) sits in the main view area.
   * `zoom` changes the zoom too (around the rectangle); omitted keeps it.
   */
  focusScreenRect: (rect: ScreenRect, opts?: { zoom?: number }) => void;
  /** Same, for a rectangle in world coordinates. */
  focusWorldRect: (rect: Rect, opts?: { zoom?: number }) => void;
  /** Cards report their rendered size so placement never stacks cards. */
  reportCardSize: (id: string, size: Size) => void;
  /** Move a card to the nearest free spot at or right of `at`; returns where it went. */
  placeCardFreely: (id: string, at: Point, size: Size) => Point;
  setPanelOpen: (open: boolean) => void;
  postZhorai: (event: ZhoraiEvent) => void;
  startOver: () => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

export function CanvasProvider({
  children,
  store = localCanvasStore,
}: {
  children: React.ReactNode;
  store?: CanvasStore;
}) {
  const [state, setState] = useState<CanvasState>(createEmptyCanvasState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [pendingSongLabFocus, setPendingSongLabFocus] = useState<{ id: string; align: boolean } | null>(null);
  const animFrame = useRef<number | null>(null);
  /** Rendered card sizes in world units (layout size, unaffected by zoom). */
  const cardSizes = useRef(new Map<string, Size>());
  const sizeOf = useCallback((c: CanvasCard): Size => cardSizes.current.get(c.id) ?? CARD_SIZE[c.kind], []);
  const reportCardSize = useCallback((id: string, size: Size) => {
    cardSizes.current.set(id, size);
  }, []);
  const boardSizeRef = useRef({ width: 1280, height: 800 });
  const stateRef = useRef(state);
  stateRef.current = state;
  const panelOpenRef = useRef(isPanelOpen);
  panelOpenRef.current = isPanelOpen;

  // Hydrate from storage on the client only (avoids SSR mismatch).
  useEffect(() => {
    setState(store.load());
    setIsHydrated(true);
  }, [store]);

  // Debounced persistence.
  useEffect(() => {
    if (!isHydrated) return;
    const t = setTimeout(() => store.save(state), SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [state, isHydrated, store]);

  // Flush on tab close so the latest drag/pan isn't lost.
  useEffect(() => {
    if (!isHydrated) return;
    const flush = () => store.save(stateRef.current);
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, [isHydrated, store]);

  const setBoardSize = useCallback((size: { width: number; height: number }) => {
    boardSizeRef.current = size;
  }, []);

  const cancelViewportAnimation = useCallback(() => {
    if (animFrame.current !== null) cancelAnimationFrame(animFrame.current);
    animFrame.current = null;
  }, []);
  useEffect(() => cancelViewportAnimation, [cancelViewportAnimation]);

  /** Ease the viewport to `target` (instant with reduced motion). Any user pan/zoom cancels it. */
  const animateViewportTo = useCallback(
    (target: Viewport) => {
      cancelViewportAnimation();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const from = stateRef.current.viewport;
      if (reduced) {
        setState((s) => ({ ...s, viewport: target }));
        return;
      }
      const t0 = performance.now();
      const step = (now: number) => {
        const k = easeInOutCubic(Math.min(1, (now - t0) / FOCUS_MS));
        const vp = {
          x: from.x + (target.x - from.x) * k,
          y: from.y + (target.y - from.y) * k,
          zoom: from.zoom + (target.zoom - from.zoom) * k,
        };
        setState((s) => ({ ...s, viewport: vp }));
        animFrame.current = k < 1 ? requestAnimationFrame(step) : null;
      };
      animFrame.current = requestAnimationFrame(step);
    },
    [cancelViewportAnimation]
  );

  const focusWorldRect = useCallback(
    (rect: Rect, opts?: { zoom?: number }) => {
      const vp = stateRef.current.viewport;
      const { width, height } = boardSizeRef.current;
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, opts?.zoom ?? vp.zoom));
      // Put the rectangle's centre where new cards go (left of Zhorai's menu).
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      animateViewportTo({ zoom, x: Math.round(width * 0.42 - cx * zoom), y: Math.round(height * 0.48 - cy * zoom) });
    },
    [animateViewportTo]
  );

  const focusScreenRect = useCallback(
    (rect: ScreenRect, opts?: { zoom?: number }) => {
      const vp = stateRef.current.viewport;
      focusWorldRect(
        { x: (rect.left - vp.x) / vp.zoom, y: (rect.top - vp.y) / vp.zoom, width: rect.width / vp.zoom, height: rect.height / vp.zoom },
        opts
      );
    },
    [focusWorldRect]
  );

  const setViewport = useCallback((vp: Viewport | ((prev: Viewport) => Viewport)) => {
    cancelViewportAnimation();
    setState((s) => ({ ...s, viewport: typeof vp === 'function' ? vp(s.viewport) : vp }));
  }, [cancelViewportAnimation]);

  const zoomBy = useCallback((factor: number, anchor?: { x: number; y: number }) => {
    const board = boardSizeRef.current;
    const a = anchor ?? { x: board.width / 2, y: board.height / 2 };
    cancelViewportAnimation();
    setState((st) => {
      const vp = st.viewport;
      // Zooming out goes past the usual limit when cards are off screen, until
      // they shrink into view around the zoom point. It never pans by itself.
      const box = boundsOf(cardRects(st.cards, sizeOf));
      const needed = box ? zoomToSeeAll(box, vp, a, board) : MIN_ZOOM;
      const floor = Math.max(ABSOLUTE_MIN_ZOOM, Math.min(MIN_ZOOM, needed, vp.zoom));
      const zoom = Math.min(MAX_ZOOM, Math.max(floor, vp.zoom * factor));
      const k = zoom / vp.zoom;
      return { ...st, viewport: { zoom, x: a.x - (a.x - vp.x) * k, y: a.y - (a.y - vp.y) * k } };
    });
  }, [cancelViewportAnimation, sizeOf]);

  const resetView = useCallback(() => {
    cancelViewportAnimation();
    setState((s) => ({ ...s, viewport: { x: 0, y: 0, zoom: 1 } }));
  }, [cancelViewportAnimation]);

  const updateCard = useCallback(<T extends CanvasCard>(id: string, fn: (card: T) => T) => {
    setState((s) => ({
      ...s,
      cards: s.cards.map((c) => (c.id === id ? fn(c as T) : c)),
    }));
  }, []);

  const moveCard = useCallback(
    (id: string, x: number, y: number) => updateCard(id, (c) => ({ ...c, x, y })),
    [updateCard]
  );

  /** Re-order so the card renders last (on top). */
  const bringToFront = useCallback((id: string) => {
    setState((s) => {
      const idx = s.cards.findIndex((c) => c.id === id);
      if (idx < 0 || idx === s.cards.length - 1) return s;
      const cards = [...s.cards];
      const [card] = cards.splice(idx, 1);
      cards.push(card);
      return { ...s, cards };
    });
  }, []);

  const removeCard = useCallback((id: string) => {
    const card = stateRef.current.cards.find((c) => c.id === id);
    if (card?.kind === 'song' && card.data.song) void deleteAudio(card.data.song.audioKey);
    setState((s) => ({ ...s, cards: s.cards.filter((c) => c.id !== id) }));
    cardSizes.current.delete(id);
    setExpandedCardId((cur) => (cur === id ? null : cur));
  }, []);

  const postZhorai = useCallback((event: ZhoraiEvent) => {
    const now = Date.now();
    const lines: ZhoraiMessage[] = ZHORAI_LINES[event].map((line, i) => ({
      ...line,
      id: uid('msg'),
      event,
      createdAt: now + i,
    }));
    setState((s) => ({ ...s, messages: [...s.messages, ...lines].slice(-100) }));
    if (!panelOpenRef.current) setUnreadCount((n) => n + lines.length);
  }, []);

  const completeOnboarding = useCallback(() => {
    if (stateRef.current.hasOnboarded) return;
    setState((s) => ({ ...s, hasOnboarded: true }));
    postZhorai('welcome');
  }, [postZhorai]);

  const setMenuMode = useCallback((menuMode: MenuMode) => {
    setState((s) => ({ ...s, menuMode }));
  }, []);

  /** Add a card at an auto-placed spot, panning to reveal it if needed. */
  const addCard = useCallback((build: (pos: { x: number; y: number }) => CanvasCard) => {
    setState((s) => {
      const kind = build({ x: 0, y: 0 }).kind;
      const pos = placeNewCard(kind, s.cards, s.viewport, boardSizeRef.current, sizeOf);
      const card = build(pos);
      const reveal = viewportToReveal(card, s.viewport, boardSizeRef.current);
      return { ...s, cards: [...s.cards, card], viewport: reveal ?? s.viewport };
    });
  }, [sizeOf]);

  const placeCardFreely = useCallback(
    (id: string, at: Point, size: Size): Point => {
      const others = stateRef.current.cards.filter((c) => c.id !== id);
      const spot = findFreeSpot(at, size, cardRects(others, sizeOf));
      setState((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? { ...c, ...spot } : c)) }));
      return spot;
    },
    [sizeOf]
  );

  const openLesson = useCallback<CanvasContextValue['openLesson']>(
    (lessonId, opts) => {
      // One card per lesson — focus the existing one.
      const existing = stateRef.current.cards.find(
        (c): c is LessonCard => c.kind === 'lesson' && c.lessonId === lessonId
      );
      let id = existing?.id;
      if (existing) {
        const reveal = viewportToReveal(existing, stateRef.current.viewport, boardSizeRef.current);
        if (reveal) setState((s) => ({ ...s, viewport: reveal }));
        bringToFront(existing.id);
      } else {
        id = uid('lesson');
        const newId = id;
        addCard(
          (pos): LessonCard => ({
            id: newId,
            kind: 'lesson',
            title: LESSONS[lessonId].title,
            lessonId,
            createdAt: Date.now(),
            ...pos,
          })
        );
      }
      if (opts?.expand && id) {
        setExpandedCardId(id);
        // Zhorai's side-panel lines are written for the Zhorai lesson only.
        if (lessonId === 'zhorai') postZhorai('lesson-opened');
      }
    },
    [addCard, bringToFront, postZhorai]
  );

  const chooseMenuItem = useCallback(
    (id: MenuChoiceId) => {
      const choice = MENU_CHOICES.find((c) => c.id === id);
      if (!choice || choice.isComingSoon) return;
      const now = Date.now();

      if (id === 'create-song') {
        addCard(
          (pos): SongCard => ({
            id: uid('song'),
            kind: 'song',
            title: choice.title,
            createdAt: now,
            ...pos,
            data: { inputMode: 'prompt', prompt: '', lyricsInput: '', styleInput: '', status: 'input' },
          })
        );
      } else if (id === 'create-story') {
        addCard(
          (pos): StoryCard => ({
            id: uid('story'),
            kind: 'story',
            title: choice.title,
            createdAt: now,
            ...pos,
            data: { prompt: '', status: 'input', pages: [], pageIndex: 0 },
          })
        );
      } else if (id === 'teach-zhorai') {
        openLesson('zhorai');
      }
    },
    [addCard, openLesson]
  );

  const updateSongData = useCallback(
    (id: string, patch: Partial<SongCardData>) =>
      updateCard<SongCard>(id, (c) => ({ ...c, data: { ...c.data, ...patch } })),
    [updateCard]
  );

  const updateSongInput = useCallback<CanvasContextValue['updateSongInput']>(
    (id, patch) => updateSongData(id, patch),
    [updateSongData]
  );

  const generateSong = useCallback(
    async (id: string) => {
      const card = stateRef.current.cards.find((c): c is SongCard => c.id === id && c.kind === 'song');
      if (!card || card.data.status === 'generating') return;
      const { inputMode, prompt, lyricsInput, styleInput } = card.data;
      const useOwnLyrics = inputMode === 'lyrics';
      const text = (useOwnLyrics ? lyricsInput : prompt).trim();
      if (!text) return;

      postZhorai('song-started');

      try {
        // Stage 1 — lyrics (skipped when the user wrote their own).
        let lyricsResult: LyricsResponse;
        if (useOwnLyrics) {
          updateSongData(id, { status: 'generating', stage: 'music', skippedLyrics: true, error: undefined });
          lyricsResult = {
            title: card.title === 'Create a song' ? 'My song' : card.title,
            lyrics: text,
            stylePrompt: styleInput.trim(),
            logprobs: null,
            provider: undefined,
            model: '',
          };
        } else {
          updateSongData(id, { status: 'generating', stage: 'lyrics', skippedLyrics: false, error: undefined });
          lyricsResult = await postJson<LyricsResponse>('/api/song/lyrics', { prompt: text });
          updateSongData(id, { stage: 'music' });
        }

        // Stage 2 — music.
        const music = await postJson<GenerateResponse>('/api/song/generate', {
          lyrics: lyricsResult.lyrics,
          style: lyricsResult.stylePrompt,
        });

        const songId = uid('track');
        const blob = base64ToBlob(music.audioBase64, music.mimeType);
        await putAudio(songId, blob);

        const song: SongRecord = {
          id: songId,
          title: lyricsResult.title,
          prompt: useOwnLyrics ? '' : text,
          lyrics: lyricsResult.lyrics,
          lyricsSource: useOwnLyrics ? 'user' : 'llm',
          lyricsProvider: lyricsResult.provider,
          lyricsModel: lyricsResult.model || undefined,
          logprobs: lyricsResult.logprobs ?? null,
          stylePrompt: music.stylePrompt,
          musicPromptSent: music.musicPromptSent,
          provider: music.provider,
          providerParams: music.providerParams,
          audioKey: songId,
          mimeType: music.mimeType,
          durationSec: music.durationSec,
          createdAt: Date.now(),
        };
        updateCard<SongCard>(id, (c) => ({
          ...c,
          title: song.title,
          data: { ...c.data, status: 'ready', stage: undefined, error: undefined, song },
        }));
        postZhorai('song-ready');
      } catch (error) {
        updateSongData(id, {
          status: 'error',
          stage: undefined,
          error: error instanceof Error ? error.message : FRIENDLY_ERRORS.generic,
        });
        postZhorai('song-error');
      }
    },
    [postZhorai, updateCard, updateSongData]
  );

  const updateStoryData = useCallback(
    (id: string, fn: (d: StoryCardData) => Partial<StoryCardData>) =>
      updateCard<StoryCard>(id, (c) => ({ ...c, data: { ...c.data, ...fn(c.data) } })),
    [updateCard]
  );

  const updateStoryPrompt = useCallback<CanvasContextValue['updateStoryPrompt']>(
    (id, prompt) => updateStoryData(id, () => ({ prompt })),
    [updateStoryData]
  );

  const writeNextStoryPage = useCallback(
    async (id: string) => {
      const card = stateRef.current.cards.find((c): c is StoryCard => c.id === id && c.kind === 'story');
      if (!card || card.data.status === 'writing') return;
      const { prompt, pages } = card.data;
      if (!prompt.trim() || pages[pages.length - 1]?.isLastPage) return;
      if (pages.length === 0) postZhorai('story-started');

      updateStoryData(id, () => ({ status: 'writing', error: undefined }));
      try {
        const result = await postJson<StoryPageResponse>(
          '/api/story/page',
          { prompt: prompt.trim(), pages: pages.map((p) => p.text) },
          STORY_ERROR_COPY
        );
        const page: StoryPage = {
          id: uid('page'),
          text: result.text,
          source: 'llm',
          isLastPage: result.isLastPage || undefined,
          provider: result.provider,
          model: result.model,
          logprobs: result.logprobs ?? null,
          createdAt: Date.now(),
        };
        updateCard<StoryCard>(id, (c) => {
          const nextPages = [...c.data.pages, page];
          return {
            ...c,
            title: c.data.pages.length === 0 && result.title ? result.title : c.title,
            data: { ...c.data, status: 'ready', error: undefined, pages: nextPages, pageIndex: nextPages.length - 1 },
          };
        });
      } catch (error) {
        updateStoryData(id, (d) => ({
          status: d.pages.length ? 'ready' : 'error',
          error: error instanceof Error ? error.message : STORY_ERRORS.generic,
        }));
        postZhorai('story-error');
      }
    },
    [postZhorai, updateCard, updateStoryData]
  );

  const turnStoryPage = useCallback<CanvasContextValue['turnStoryPage']>(
    (id, delta) => {
      const card = stateRef.current.cards.find((c): c is StoryCard => c.id === id && c.kind === 'story');
      if (!card || card.data.status === 'writing') return;
      const { pageIndex, pages } = card.data;
      const target = pageIndex + delta;
      if (target < 0) return;
      if (target < pages.length) {
        updateStoryData(id, () => ({ pageIndex: target, error: undefined }));
      } else if (!pages[pages.length - 1]?.isLastPage) {
        void writeNextStoryPage(id);
      }
    },
    [updateStoryData, writeNextStoryPage]
  );

  const editStoryPage = useCallback<CanvasContextValue['editStoryPage']>(
    (id, pageIndex, text) => {
      const clean = text.trim();
      if (!clean) return;
      updateStoryData(id, (d) => ({
        pages: d.pages.map((p, i) => (i === pageIndex && p.text !== clean ? { ...p, text: clean, source: 'edited' } : p)),
      }));
    },
    [updateStoryData]
  );

  const expandCard = useCallback(
    (id: string) => {
      setExpandedCardId(id);
      bringToFront(id);
      const card = stateRef.current.cards.find((c) => c.id === id);
      if (card?.kind === 'lesson' && card.lessonId === 'zhorai') postZhorai('lesson-opened');
    },
    [bringToFront, postZhorai]
  );

  const collapseCard = useCallback(() => setExpandedCardId(null), []);

  const openSongLab = useCallback(
    (songCardId: string) => {
      const existing = stateRef.current.cards.find(
        (c): c is SongLabCard => c.kind === 'songLab' && c.songCardId === songCardId
      );
      if (existing) {
        bringToFront(existing.id);
        setPendingSongLabFocus({ id: existing.id, align: false });
        return;
      }
      const song = stateRef.current.cards.find((c): c is SongCard => c.id === songCardId && c.kind === 'song');
      if (!song?.data.song) return;
      const id = uid('songlab');
      const card: SongLabCard = {
        id,
        kind: 'songLab',
        title: song.data.song.title,
        songCardId,
        // Own-lyrics songs have no prompt; their style description is the closest thing.
        prompt: song.data.song.prompt.trim() || song.data.song.stylePrompt,
        createdAt: Date.now(),
        // Provisional: once measured, the group moves beside the song into free space (SongLabGroup).
        x: song.x,
        y: song.y,
      };
      setState((s) => ({ ...s, cards: [...s.cards, card] }));
      setPendingSongLabFocus({ id, align: true });
    },
    [bringToFront]
  );

  const clearSongLabFocus = useCallback(() => setPendingSongLabFocus(null), []);

  const setPanelOpen = useCallback((open: boolean) => {
    setIsPanelOpen(open);
    if (open) setUnreadCount(0);
  }, []);

  const startOver = useCallback(() => {
    store.clear();
    void clearAllAudio();
    setState(createEmptyCanvasState());
    setExpandedCardId(null);
    setUnreadCount(0);
    setIsPanelOpen(false);
  }, [store]);

  const value = useMemo<CanvasContextValue>(
    () => ({
      isHydrated,
      cards: state.cards,
      viewport: state.viewport,
      hasOnboarded: state.hasOnboarded,
      menuMode: state.menuMode,
      messages: state.messages,
      unreadCount,
      isPanelOpen,
      expandedCardId,
      setBoardSize,
      setViewport,
      zoomBy,
      resetView,
      moveCard,
      bringToFront,
      removeCard,
      completeOnboarding,
      setMenuMode,
      chooseMenuItem,
      openLesson,
      updateSongInput,
      generateSong,
      updateStoryPrompt,
      writeNextStoryPage,
      turnStoryPage,
      editStoryPage,
      expandCard,
      collapseCard,
      openSongLab,
      pendingSongLabFocus,
      clearSongLabFocus,
      focusScreenRect,
      focusWorldRect,
      reportCardSize,
      placeCardFreely,
      setPanelOpen,
      postZhorai,
      startOver,
    }),
    [
      isHydrated,
      state,
      unreadCount,
      isPanelOpen,
      expandedCardId,
      setBoardSize,
      setViewport,
      zoomBy,
      resetView,
      moveCard,
      bringToFront,
      removeCard,
      completeOnboarding,
      setMenuMode,
      chooseMenuItem,
      openLesson,
      updateSongInput,
      generateSong,
      updateStoryPrompt,
      writeNextStoryPage,
      turnStoryPage,
      editStoryPage,
      expandCard,
      collapseCard,
      openSongLab,
      pendingSongLabFocus,
      clearSongLabFocus,
      focusScreenRect,
      focusWorldRect,
      reportCardSize,
      placeCardFreely,
      setPanelOpen,
      postZhorai,
      startOver,
    ]
  );

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
}

export function useCanvas(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) throw new Error('useCanvas must be used within a CanvasProvider');
  return ctx;
}
