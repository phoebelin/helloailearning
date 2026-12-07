'use client';

/**
 * Positions a card in world space and makes it draggable from anywhere on its
 * surface except interactive controls (inputs, buttons, sliders, links).
 * Movement is divided by zoom so the card tracks the pointer at any scale.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useCanvas } from '@/lib/context/canvas-context';
import type { CanvasCard as CanvasCardModel } from '@/types/canvas';
import { CARD_SIZE } from '@/lib/canvas/placement';

const INTERACTIVE = 'input, textarea, button, select, a, label, [role="slider"], [role="radio"], [data-no-drag]';
const DRAG_THRESHOLD = 3;

export function CanvasCardFrame({
  card,
  children,
}: {
  card: CanvasCardModel;
  children: React.ReactNode;
}) {
  const { viewport, moveCard, bringToFront, reportCardSize } = useCanvas();
  const frameRef = useRef<HTMLDivElement>(null);

  // Report the rendered size (layout px = world units) so new cards are never placed on top.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const report = () => reportCardSize(card.id, { width: el.offsetWidth, height: el.offsetHeight });
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [card.id, reportCardSize]);
  const drag = useRef<{ pointerId: number; sx: number; sy: number; cx: number; cy: number; moved: boolean } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    bringToFront(card.id);
    const target = e.target as HTMLElement;
    if (target.closest(INTERACTIVE)) return;
    // Song Lab is a wide group of cards: it drags by its title only, so the rest pans the canvas.
    if (card.kind === 'songLab' && !target.closest('[data-drag-handle]')) return;
    e.stopPropagation();
    // Pointer capture is taken only once a real drag starts (see onPointerMove);
    // capturing here would retarget plain clicks away from the card's content.
    drag.current = { pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, cx: card.x, cy: card.y, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = (e.clientX - d.sx) / viewport.zoom;
    const dy = (e.clientY - d.sy) / viewport.zoom;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    moveCard(card.id, Math.round(d.cx + dx), Math.round(d.cy + dy));
  };

  // A drag must never outlive its pointer (window switch, context menu).
  useEffect(() => {
    const reset = () => {
      drag.current = null;
      setIsDragging(false);
    };
    window.addEventListener('blur', reset);
    return () => window.removeEventListener('blur', reset);
  }, []);

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    setIsDragging(false);
    // Swallow the click that follows a real drag so e.g. lesson cards don't open.
    if (d.moved) {
      const swallow = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    }
  };

  return (
    <div
      ref={frameRef}
      data-testid={`canvas-card-${card.kind}`}
      data-card-id={card.id}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      // No text selection or native drag while moving a card (they cancel the pointer).
      onMouseDown={(e) => drag.current && e.preventDefault()}
      className="canvas-card-pop"
      style={{
        position: 'absolute',
        left: card.x,
        top: card.y,
        // Song Lab sizes itself to its own board.
        width: card.kind === 'songLab' ? 'max-content' : CARD_SIZE[card.kind].width,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: isDragging ? 'none' : undefined,
        filter: isDragging ? 'drop-shadow(0 12px 24px rgba(0,0,0,0.12))' : undefined,
        transition: isDragging ? 'none' : 'filter 150ms ease',
      }}
    >
      {children}
    </div>
  );
}
