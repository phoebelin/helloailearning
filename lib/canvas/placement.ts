/**
 * Automatic placement for new cards (PRD 0005 §3): near the last card, but users
 * can drag them anywhere afterwards. No "tidy up".
 */

import type { CanvasCard, Point, Viewport } from '@/types/canvas';

/** Nominal world-space size of each card kind (used for placement + centering). */
export const CARD_SIZE: Record<CanvasCard['kind'], { width: number; height: number }> = {
  song: { width: 360, height: 420 },
  lesson: { width: 300, height: 320 },
  story: { width: 400, height: 460 },
  /** Nominal: the Song Lab group sizes itself; this is only used to place cards after it. */
  songLab: { width: 2420, height: 1500 },
};

/** Leaves room for the icon buttons that sit beside a song card. */
export const CARD_GAP = 96;

export interface Size {
  width: number;
  height: number;
}
export interface Rect extends Point, Size {}

/** How big a card is: its measured size when known, else the nominal size for its kind. */
export type SizeOf = (card: CanvasCard) => Size;
export const nominalSize: SizeOf = (card) => CARD_SIZE[card.kind];

/** Convert a screen point (relative to the board element) into world coordinates. */
export function screenToWorld(p: Point, viewport: Viewport): Point {
  return { x: (p.x - viewport.x) / viewport.zoom, y: (p.y - viewport.y) / viewport.zoom };
}

/** True when two rectangles come closer than `gap` to each other. */
export function overlaps(a: Rect, b: Rect, gap = 0): boolean {
  return a.x < b.x + b.width + gap && a.x + a.width + gap > b.x && a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
}

/**
 * The nearest free spot at or to the right of `at` where a card of `size`
 * doesn't touch any of `obstacles` (keeping `gap` between cards). Cards are
 * never stacked: a blocked spot moves just past the card in the way, same row.
 */
export function findFreeSpot(at: Point, size: Size, obstacles: Rect[], gap = CARD_GAP): Point {
  const spot = { x: Math.round(at.x), y: Math.round(at.y) };
  for (let i = 0; i <= obstacles.length; i++) {
    const hit = obstacles.find((o) => overlaps({ ...spot, ...size }, o, gap));
    if (!hit) break;
    spot.x = Math.round(hit.x + hit.width + gap);
  }
  return spot;
}

export function cardRects(cards: CanvasCard[], sizeOf: SizeOf = nominalSize): Rect[] {
  return cards.map((c) => ({ x: c.x, y: c.y, ...sizeOf(c) }));
}

/**
 * Where to put a new card of `kind`:
 * - first card: centred in the visible area (nudged left/up so it isn't under Zhorai's menu)
 * - otherwise: to the right of the most recently created card, same top edge
 * and in both cases moved along the row until it doesn't overlap any card.
 */
export function placeNewCard(
  kind: CanvasCard['kind'],
  cards: CanvasCard[],
  viewport: Viewport,
  boardSize: { width: number; height: number },
  sizeOf: SizeOf = nominalSize
): Point {
  const size = CARD_SIZE[kind];
  let at: Point;
  if (cards.length === 0) {
    const center = screenToWorld({ x: boardSize.width * 0.42, y: boardSize.height * 0.45 }, viewport);
    at = { x: center.x - size.width / 2, y: center.y - size.height / 2 };
  } else {
    const last = cards.reduce((a, b) => (b.createdAt >= a.createdAt ? b : a));
    at = { x: last.x + sizeOf(last).width + CARD_GAP, y: last.y };
  }
  return findFreeSpot(at, size, cardRects(cards, sizeOf));
}

/**
 * Viewport that brings a card fully into view if it's (partly) off-screen.
 * Returns null when no pan is needed.
 */
export function viewportToReveal(
  card: Point & { kind: CanvasCard['kind'] },
  viewport: Viewport,
  boardSize: { width: number; height: number },
  margin = 80,
  size: Size = CARD_SIZE[card.kind]
): Viewport | null {
  const left = card.x * viewport.zoom + viewport.x;
  const top = card.y * viewport.zoom + viewport.y;
  const right = left + size.width * viewport.zoom;
  const bottom = top + size.height * viewport.zoom;
  const fits =
    left >= margin &&
    top >= margin &&
    right <= boardSize.width - margin &&
    bottom <= boardSize.height - margin;
  if (fits) return null;
  // Centre the card horizontally in the left ~80% (menu sits bottom-right).
  const targetCx = boardSize.width * 0.42;
  const targetCy = boardSize.height * 0.45;
  return {
    zoom: viewport.zoom,
    x: Math.round(targetCx - (card.x + size.width / 2) * viewport.zoom),
    y: Math.round(targetCy - (card.y + size.height / 2) * viewport.zoom),
  };
}

/** Bounding box of every card, or null with no cards. */
export function boundsOf(rects: Rect[]): Rect | null {
  if (!rects.length) return null;
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  const right = Math.max(...rects.map((r) => r.x + r.width));
  const bottom = Math.max(...rects.map((r) => r.y + r.height));
  return { x, y, width: right - x, height: bottom - y };
}

/** True when a world rectangle is entirely on screen at this viewport. */
export function isRectVisible(rect: Rect, viewport: Viewport, boardSize: Size): boolean {
  const left = rect.x * viewport.zoom + viewport.x;
  const top = rect.y * viewport.zoom + viewport.y;
  return left >= 0 && top >= 0 && left + rect.width * viewport.zoom <= boardSize.width && top + rect.height * viewport.zoom <= boardSize.height;
}

/**
 * How far zoom can go when zooming around a screen point `anchor` before every
 * card is on screen (with `margin` px to spare). Zooming keeps the world point
 * under the anchor fixed, so the view never jumps: everything simply shrinks
 * toward the anchor until the cards come into view. Infinity when they already fit.
 */
export function zoomToSeeAll(box: Rect, viewport: Viewport, anchor: { x: number; y: number }, boardSize: Size, margin = 40): number {
  const wx = (anchor.x - viewport.x) / viewport.zoom;
  const wy = (anchor.y - viewport.y) / viewport.zoom;
  // Keep the margin smaller than the gap to the edge, so an anchor at an edge still works.
  const room = (gap: number) => Math.max(1, gap - Math.min(margin, gap / 2));
  let zoom = Infinity;
  if (box.x < wx) zoom = Math.min(zoom, room(anchor.x) / (wx - box.x));
  if (box.x + box.width > wx) zoom = Math.min(zoom, room(boardSize.width - anchor.x) / (box.x + box.width - wx));
  if (box.y < wy) zoom = Math.min(zoom, room(anchor.y) / (wy - box.y));
  if (box.y + box.height > wy) zoom = Math.min(zoom, room(boardSize.height - anchor.y) / (box.y + box.height - wy));
  return zoom;
}
