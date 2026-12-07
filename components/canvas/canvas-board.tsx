'use client';

/**
 * Infinite canvas surface: dot-grid background, drag the background to pan,
 * scroll / pinch to zoom around the cursor. Cards render inside a single
 * transformed layer so they pan and zoom together.
 */

import React, { useEffect, useRef } from 'react';
import { useCanvas } from '@/lib/context/canvas-context';

const GRID = 24;
/** Dots closer than this (screen px) are thinned out, so a far zoom-out stays readable. */
const MIN_GRID_PX = 12;

/** True when a scrollable region inside a card can still scroll in the wheel's direction. */
function canScrollWithin(el: HTMLElement, dx: number, dy: number): boolean {
  const maxY = el.scrollHeight - el.clientHeight;
  const maxX = el.scrollWidth - el.clientWidth;
  if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? el.scrollTop > 0 : el.scrollTop < maxY - 1;
  return dx < 0 ? el.scrollLeft > 0 : el.scrollLeft < maxX - 1;
}
/** Controls (and drag handles) inside a pannable group keep their own pointer behaviour. */
const PAN_EXCLUDE = 'input, textarea, button, select, a, label, [role="slider"], [data-no-drag], [data-drag-handle]';

export function CanvasBoard({ children }: { children: React.ReactNode }) {
  const { viewport, setViewport, zoomBy, setBoardSize } = useCanvas();
  const ref = useRef<HTMLDivElement>(null);
  const pan = useRef<{ pointerId: number; startX: number; startY: number; vx: number; vy: number } | null>(null);

  // Track board size for placement / centring.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setBoardSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [setBoardSize]);

  // Figma-style navigation. Wheel needs a non-passive listener to preventDefault
  // (stops page scroll and browser zoom).
  //  - two-finger trackpad scroll / mouse wheel → pan (shift+wheel pans sideways)
  //  - trackpad pinch (arrives as ctrl+wheel) or ⌘/ctrl+wheel → zoom around the cursor
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const isZoom = e.ctrlKey || e.metaKey;
      // Let scrollable regions inside cards (e.g. lyrics) scroll normally.
      const target = e.target as HTMLElement;
      // ...but only while they can actually scroll; at their end the wheel pans the canvas
      // again instead of being swallowed (which felt like the pan had locked).
      const scroller = target.closest<HTMLElement>('[data-canvas-scroll]');
      if (!isZoom && scroller && canScrollWithin(scroller, e.deltaX, e.deltaY)) return;
      e.preventDefault();

      // Normalise line/page deltas (some mice) to pixels.
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      let dx = e.deltaX * unit;
      let dy = e.deltaY * unit;

      if (isZoom) {
        const rect = el.getBoundingClientRect();
        const anchor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        // Pinch gives small deltas; ⌘+mouse wheel gives large ones — clamp so both feel smooth.
        const step = Math.max(-50, Math.min(50, dy));
        zoomBy(Math.exp(-step * 0.01), anchor);
        return;
      }

      // Shift + vertical wheel = horizontal pan (mouse users).
      if (e.shiftKey && dx === 0) {
        dx = dy;
        dy = 0;
      }
      setViewport((vp) => ({ ...vp, x: vp.x - dx, y: vp.y - dy }));
    };

    // Safari doesn't send ctrl+wheel for pinch; it sends proprietary gesture events.
    let gestureScale = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureScale = 1;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const g = e as Event & { scale: number; clientX: number; clientY: number };
      const rect = el.getBoundingClientRect();
      zoomBy(g.scale / gestureScale, { x: g.clientX - rect.left, y: g.clientY - rect.top });
      gestureScale = g.scale;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
    };
  }, [zoomBy, setViewport]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Middle-button drag pans from anywhere (like Figma); left-drag pans only on the background.
    const target = e.target as HTMLElement;
    // Inside a group laid out on the canvas (Song Lab), anything that isn't a control pans too.
    const onPannable = !!target.closest('[data-canvas-pan]') && !target.closest(PAN_EXCLUDE);
    const onBackground = e.target === e.currentTarget || !!target.dataset.canvasLayer || onPannable;
    if (!(e.button === 1 || (e.button === 0 && onBackground))) return;
    if (e.button === 1) e.preventDefault(); // no autoscroll cursor
    e.currentTarget.setPointerCapture(e.pointerId);
    pan.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, vx: viewport.x, vy: viewport.y };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || p.pointerId !== e.pointerId) return;
    setViewport((vp) => ({ ...vp, x: p.vx + (e.clientX - p.startX), y: p.vy + (e.clientY - p.startY) }));
  };

  const endPan = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pan.current?.pointerId === e.pointerId) pan.current = null;
  };

  // While a pan is starting, stop the browser from selecting text or beginning a native
  // drag of text/images: a native drag cancels the pointer and the pan seems to lock.
  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pan.current) {
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
    }
  };

  // A pan must never outlive its pointer (lost capture, window switch, context menu).
  useEffect(() => {
    const reset = () => {
      pan.current = null;
    };
    window.addEventListener('blur', reset);
    return () => window.removeEventListener('blur', reset);
  }, []);

  let gridSize = GRID * viewport.zoom;
  while (gridSize < MIN_GRID_PX) gridSize *= 2;

  return (
    <div
      ref={ref}
      data-testid="canvas-board"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      onLostPointerCapture={endPan}
      onMouseDown={onMouseDown}
      onDragStart={(e) => e.preventDefault()}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        touchAction: 'none',
        cursor: pan.current ? 'grabbing' : 'grab',
        backgroundColor: 'var(--canvas-bg, #f7f7f8)',
        backgroundImage: 'radial-gradient(circle, var(--canvas-dot, #d4d4d8) 1.2px, transparent 1.3px)',
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`,
      }}
    >
      <div
        data-canvas-layer="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {children}
      </div>
    </div>
  );
}
