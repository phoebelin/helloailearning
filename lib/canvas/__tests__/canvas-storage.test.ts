import {
  CANVAS_STORAGE_KEY,
  createEmptyCanvasState,
  localCanvasStore,
  MAX_ZOOM,
  parseCanvasState,
} from '../canvas-storage';
import { boundsOf, CARD_GAP, CARD_SIZE, findFreeSpot, isRectVisible, overlaps, zoomToSeeAll, placeNewCard, viewportToReveal } from '../placement';
import type { CanvasState, SongCard } from '@/types/canvas';
import { FRIENDLY_ERRORS } from '@/lib/data/canvas-content';

function songCard(overrides: Partial<SongCard> = {}): SongCard {
  return {
    id: 'song-1',
    kind: 'song',
    title: 'Create a song',
    x: 10,
    y: 20,
    createdAt: 1,
    data: { inputMode: 'prompt', prompt: 'trees', lyricsInput: '', styleInput: '', status: 'input' },
    ...overrides,
  };
}

describe('canvas-storage', () => {
  beforeEach(() => localStorage.clear());

  it('returns an empty canvas when nothing is stored', () => {
    expect(localCanvasStore.load()).toEqual(createEmptyCanvasState());
  });

  it('round-trips state through localStorage', () => {
    const state: CanvasState = {
      ...createEmptyCanvasState(),
      cards: [songCard()],
      viewport: { x: 40, y: -12, zoom: 1.5 },
      hasOnboarded: true,
      menuMode: 'teach',
    };
    localCanvasStore.save(state);
    expect(JSON.parse(localStorage.getItem(CANVAS_STORAGE_KEY)!)).toEqual(state);
    expect(localCanvasStore.load()).toEqual(state);
  });

  it('clear() removes saved state', () => {
    localCanvasStore.save({ ...createEmptyCanvasState(), hasOnboarded: true });
    localCanvasStore.clear();
    expect(localCanvasStore.load().hasOnboarded).toBe(false);
  });

  it('falls back to defaults for corrupt or wrong-version data', () => {
    expect(parseCanvasState('{not json')).toEqual(createEmptyCanvasState());
    expect(parseCanvasState(JSON.stringify({ version: 2, cards: [] }))).toEqual(createEmptyCanvasState());
    expect(parseCanvasState('null')).toEqual(createEmptyCanvasState());
  });

  it('drops invalid cards and clamps zoom', () => {
    const parsed = parseCanvasState(
      JSON.stringify({
        version: 1,
        cards: [songCard(), { id: 'x', kind: 'mystery', x: 0, y: 0 }, { kind: 'song' }],
        viewport: { x: 0, y: 0, zoom: 99 },
      })
    );
    expect(parsed.cards).toHaveLength(1);
    expect(parsed.viewport.zoom).toBe(MAX_ZOOM);
  });

  it('turns an in-flight generation into a retryable error on load', () => {
    const generating = songCard({ data: { ...songCard().data, status: 'generating', stage: 'music' } });
    const parsed = parseCanvasState(JSON.stringify({ ...createEmptyCanvasState(), cards: [generating] }));
    const card = parsed.cards[0] as SongCard;
    expect(card.data.status).toBe('error');
    expect(card.data.stage).toBeUndefined();
    expect(card.data.error).toBe(FRIENDLY_ERRORS.interrupted);
    expect(card.data.prompt).toBe('trees');
  });
});

describe('placement', () => {
  const board = { width: 1400, height: 900 };
  const vp = { x: 0, y: 0, zoom: 1 };

  it('places the first card inside the visible area', () => {
    const p = placeNewCard('song', [], vp, board);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x + CARD_SIZE.song.width).toBeLessThanOrEqual(board.width);
  });

  it('places later cards to the right of the most recent card', () => {
    const older = songCard({ id: 'a', x: 100, y: 2000, createdAt: 1 });
    const newest = songCard({ id: 'b', x: 100, y: 50, createdAt: 2 });
    expect(placeNewCard('lesson', [older, newest], vp, board)).toEqual({
      x: 100 + CARD_SIZE.song.width + CARD_GAP,
      y: 50,
    });
  });

  it('never places a new card on top of an existing one', () => {
    // An older card sits where the new one would go: the new card moves past it.
    const older = songCard({ id: 'a', x: 500, y: 0, createdAt: 1 });
    const newest = songCard({ id: 'b', x: 100, y: 50, createdAt: 2 });
    const p = placeNewCard('lesson', [older, newest], vp, board);
    expect(p).toEqual({ x: 500 + CARD_SIZE.song.width + CARD_GAP, y: 50 });
    const rect = { ...p, ...CARD_SIZE.lesson };
    for (const c of [older, newest]) expect(overlaps(rect, { x: c.x, y: c.y, ...CARD_SIZE.song })).toBe(false);
  });

  it('uses measured sizes when it has them', () => {
    const tall = songCard({ id: 'a', x: 0, y: 0, createdAt: 1 });
    const sizeOf = () => ({ width: 2400, height: 1500 });
    expect(placeNewCard('song', [tall], vp, board, sizeOf)).toEqual({ x: 2400 + CARD_GAP, y: 0 });
  });

  it('knows how far to zoom out around a point before every card is on screen', () => {
    const rects = [
      { x: -5000, y: 0, width: 400, height: 300 },
      { x: 8000, y: 3000, width: 2400, height: 1500 },
    ];
    const box = boundsOf(rects)!;
    // Panned far away from every card.
    const view = { x: -40000, y: -30000, zoom: 1 };
    const anchor = { x: 300, y: 200 };
    const zoom = zoomToSeeAll(box, view, anchor, board);
    expect(zoom).toBeLessThan(0.1);
    // Zooming around the anchor (no panning) to that zoom shows them all.
    const k = zoom / view.zoom;
    const after = { zoom, x: anchor.x - (anchor.x - view.x) * k, y: anchor.y - (anchor.y - view.y) * k };
    expect(isRectVisible(box, after, board)).toBe(true);
    // Already in view: no need to go past the usual limit.
    expect(zoomToSeeAll({ x: 100, y: 100, width: 100, height: 100 }, { x: 0, y: 0, zoom: 1 }, anchor, board)).toBeGreaterThan(1);
  });

  it('finds the first free spot along a row of cards', () => {
    const row = [0, 1, 2].map((i) => ({ x: i * 500, y: 0, width: 400, height: 300 }));
    expect(findFreeSpot({ x: 10, y: 10 }, { width: 300, height: 300 }, row, 50)).toEqual({ x: 1450, y: 10 });
    expect(findFreeSpot({ x: 0, y: 1000 }, { width: 300, height: 300 }, row, 50)).toEqual({ x: 0, y: 1000 });
  });

  it('accounts for pan and zoom when placing the first card', () => {
    const p = placeNewCard('song', [], { x: -1000, y: -500, zoom: 2 }, board);
    // centre of the screen in world space is far right/down of origin
    expect(p.x).toBeGreaterThan(400);
    expect(p.y).toBeGreaterThan(200);
  });

  it('only pans when a card is off-screen', () => {
    expect(viewportToReveal({ kind: 'song', x: 200, y: 200 }, vp, board)).toBeNull();
    const reveal = viewportToReveal({ kind: 'song', x: 5000, y: 200 }, vp, board);
    expect(reveal).not.toBeNull();
    expect(reveal!.zoom).toBe(1);
    expect(reveal!.x).toBeLessThan(-4000);
  });
});
