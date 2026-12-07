'use client';

/**
 * /canvas — the family building canvas (PRD 0005). Desktop first, no accounts:
 * one canvas per browser, persisted in localStorage (+ IndexedDB for audio).
 */

import React, { useEffect, useRef } from 'react';
import './canvas.css';
import { CanvasProvider, useCanvas } from '@/lib/context/canvas-context';
import { CanvasBoard } from '@/components/canvas/canvas-board';
import { CanvasCardFrame } from '@/components/canvas/canvas-card';
import { SongCardView } from '@/components/canvas/song-card';
import { StoryCardView } from '@/components/canvas/story-card';
import { ExpandedLesson, LessonCardView } from '@/components/canvas/lesson-card';
import { SongLabGroup } from '@/components/canvas/song-lab-group';
import { ZhoraiCorner } from '@/components/canvas/zhorai-corner';
import { ZhoraiPanel } from '@/components/canvas/zhorai-panel';
import { CanvasToolbar } from '@/components/canvas/canvas-toolbar';
import { isLessonId } from '@/lib/data/lessons';
import { useBlockHistoryGestures } from '@/lib/canvas/use-block-history-gestures';

/** `/canvas?lesson=<id>` (from the /courses library or an old /lessons URL) opens that lesson as a card. */
function useLessonFromUrl() {
  const { isHydrated, openLesson } = useCanvas();
  const handled = useRef(false);
  useEffect(() => {
    if (!isHydrated || handled.current) return;
    handled.current = true;
    const url = new URL(window.location.href);
    const id = url.searchParams.get('lesson');
    if (!isLessonId(id)) return;
    url.searchParams.delete('lesson');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    // Wait a frame so the board has measured itself before placing the card.
    requestAnimationFrame(() => openLesson(id, { expand: true }));
  }, [isHydrated, openLesson]);
}

function CanvasScreen() {
  const { cards, expandedCardId, isHydrated } = useCanvas();
  const expanded = cards.find((c) => c.id === expandedCardId);
  useLessonFromUrl();
  // A sideways trackpad swipe pans the canvas; it must not go back/forward a page.
  useBlockHistoryGestures();

  return (
    <main className="fixed inset-0 overflow-hidden" data-testid="canvas-root" data-hydrated={isHydrated || undefined}>
      <CanvasBoard>
        {cards.map((card) => (
          <CanvasCardFrame key={card.id} card={card}>
            {card.kind === 'song' ? (
              <SongCardView card={card} />
            ) : card.kind === 'story' ? (
              <StoryCardView card={card} />
            ) : card.kind === 'songLab' ? (
              <SongLabGroup card={card} />
            ) : (
              <LessonCardView card={card} />
            )}
          </CanvasCardFrame>
        ))}
      </CanvasBoard>
      <CanvasToolbar />
      <ZhoraiCorner />
      {expanded?.kind === 'lesson' && <ExpandedLesson card={expanded} />}
      <ZhoraiPanel />
    </main>
  );
}

export default function CanvasPage() {
  return (
    <CanvasProvider>
      <CanvasScreen />
    </CanvasProvider>
  );
}
