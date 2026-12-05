'use client';

/**
 * The song card's lightbulb ("Open it up", PRD 0006): Song Lab's cards laid
 * straight onto the canvas as one group, seeded with that song's prompt.
 * On first open the group moves beside the song (prompt card level with it)
 * into free space, never on top of other cards, then the view eases to that card. Drag the group by its title; drag anywhere else to pan.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { X } from 'lucide-react';
import { useCanvas, type ScreenRect } from '@/lib/context/canvas-context';
import { SongLab } from '@/components/song-lab/song-lab-board';
import type { RevealCard } from '@/components/song-lab/use-canvas-draw';
import { EMBED_COPY } from '@/lib/data/song-lab-copy';
import type { SongLabCard } from '@/types/canvas';
import { CARD_GAP, CARD_SIZE } from '@/lib/canvas/placement';

/** The card the view eases to when Song Lab opens: the first step of making the song. */
const FIRST_CARD = 'prompt';
/** Zoom to show the first card at (readable, with neighbours in view). */
const FOCUS_ZOOM = 1;

function boardRect(el: HTMLElement, board: Element | null): ScreenRect {
  const r = el.getBoundingClientRect();
  const b = board?.getBoundingClientRect() ?? { left: 0, top: 0 };
  return { left: r.left - b.left, top: r.top - b.top, width: r.width, height: r.height };
}

export function SongLabGroup({ card }: { card: SongLabCard }) {
  const { cards, viewport, removeCard, pendingSongLabFocus, clearSongLabFocus, focusWorldRect, focusScreenRect, placeCardFreely } = useCanvas();
  const ref = useRef<HTMLDivElement>(null);
  const song = cards.find((c) => c.id === card.songCardId);
  // A new group renders at a provisional spot; keep it hidden until it has moved into free space.
  const isPlacing = pendingSongLabFocus?.id === card.id && pendingSongLabFocus.align;

  // Place the group beside its song (prompt card level with the song), clear of
  // every other card, then ease the view to the first card.
  useEffect(() => {
    if (pendingSongLabFocus?.id !== card.id) return;
    let cancelled = false;
    const run = () => {
      const root = ref.current;
      const first = root?.querySelector<HTMLElement>(`[data-card="${FIRST_CARD}"]`);
      if (cancelled || !root || !first) return;
      const z = viewport.zoom;
      const rootBox = root.getBoundingClientRect();
      const firstBox = first.getBoundingClientRect();
      // Offsets and sizes in world units.
      const offset = { x: (firstBox.left - rootBox.left) / z, y: (firstBox.top - rootBox.top) / z };
      const firstSize = { width: firstBox.width / z, height: firstBox.height / z };
      let pos = { x: card.x, y: card.y };
      if (pendingSongLabFocus.align && song) {
        const songWidth = CARD_SIZE.song.width;
        pos = placeCardFreely(
          card.id,
          { x: song.x + songWidth + CARD_GAP, y: song.y - offset.y },
          { width: root.offsetWidth, height: root.offsetHeight }
        );
      }
      clearSongLabFocus();
      focusWorldRect({ x: pos.x + offset.x, y: pos.y + offset.y, ...firstSize }, { zoom: FOCUS_ZOOM });
    };
    // Measure after fonts load and layout settles, so card heights are final.
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(run));
    return () => {
      cancelled = true;
    };
  }, [pendingSongLabFocus, card, song, viewport.zoom, placeCardFreely, clearSongLabFocus, focusWorldRect]);

  const reveal = useCallback<RevealCard>(
    (el) => focusScreenRect(boardRect(el, el.closest('[data-testid="canvas-board"]'))),
    [focusScreenRect]
  );

  return (
    <div ref={ref} data-testid="song-lab-group" data-song-lab-id={card.id} style={isPlacing ? { visibility: 'hidden' } : undefined}>
      <SongLab
        variant="canvas"
        theme="light"
        initialPrompt={card.prompt}
        onRevealCard={reveal}
        embedNote={EMBED_COPY.openedFrom(card.title)}
        headerExtra={
          <IconButton icon={<X size={18} />} label={EMBED_COPY.close} tooltip="Close" variant="secondary" onClick={() => removeCard(card.id)} />
        }
      />
    </div>
  );
}
