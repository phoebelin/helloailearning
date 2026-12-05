'use client';

import { createContext, useContext, useEffect, useRef } from 'react';

/** True when Song Lab is showing its dark theme (canvas drawings redraw on change). */
export const SongLabThemeContext = createContext(false);

/**
 * Bring a card into view. On its own page Song Lab scrolls; on the canvas it
 * pans the canvas instead (scrolling would shift the canvas's hidden overflow).
 */
export type RevealCard = (el: HTMLElement, opts: { smooth: boolean; block: 'center' | 'nearest' }) => void;
export const scrollReveal: RevealCard = (el, { smooth, block }) =>
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block, inline: 'center' });
export const SongLabRevealContext = createContext<RevealCard>(scrollReveal);

export interface DrawArgs {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Read a Song Lab colour variable, e.g. color('--sl-brand'). */
  color: (name: string) => string;
}

/**
 * A <canvas> that redraws when `deps` change, when it resizes, and when the
 * theme flips. Handles device pixel ratio.
 */
export function useCanvasDraw(draw: (a: DrawArgs) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const dark = useContext(SongLabThemeContext);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const paint = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = cv.clientWidth;
      const height = cv.clientHeight;
      if (!width || !height) return;
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const style = getComputedStyle(cv);
      drawRef.current({ ctx, width, height, color: (n) => style.getPropertyValue(n).trim() || '#888' });
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(cv);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark, ...deps]);

  return ref;
}
