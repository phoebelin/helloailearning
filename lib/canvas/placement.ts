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
};

/** Leaves room for the icon buttons that sit beside a song card. */
export const CARD_GAP = 96;

/** Convert a screen point (relative to the board element) into world coordinates. */
export function screenToWorld(p: Point, viewport: Viewport): Point {
  return { x: (p.x - viewport.x) / viewport.zoom, y: (p.y - viewport.y) / viewport.zoom };
}

/**
 * Where to put a new card of `kind`:
 * - first card: centred in the visible area (nudged left/up so it isn't under Zhorai's menu)
 * - otherwise: to the right of the most recently created card, same top edge.
 */
export function placeNewCard(
  kind: CanvasCard['kind'],
  cards: CanvasCard[],
  viewport: Viewport,
  boardSize: { width: number; height: number }
): Point {
  const size = CARD_SIZE[kind];
  if (cards.length === 0) {
    const center = screenToWorld(
      { x: boardSize.width * 0.42, y: boardSize.height * 0.45 },
      viewport
    );
    return { x: Math.round(center.x - size.width / 2), y: Math.round(center.y - size.height / 2) };
  }
  const last = cards.reduce((a, b) => (b.createdAt >= a.createdAt ? b : a));
  const lastSize = CARD_SIZE[last.kind];
  return { x: Math.round(last.x + lastSize.width + CARD_GAP), y: Math.round(last.y) };
}

/**
 * Viewport that brings a card fully into view if it's (partly) off-screen.
 * Returns null when no pan is needed.
 */
export function viewportToReveal(
  card: Point & { kind: CanvasCard['kind'] },
  viewport: Viewport,
  boardSize: { width: number; height: number },
  margin = 80
): Viewport | null {
  const size = CARD_SIZE[card.kind];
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
