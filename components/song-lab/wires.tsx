'use client';

import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { DROPS, EDGES, LYRICS_ROUTE_LABEL } from '@/lib/data/song-lab-copy';
import type { MakingCardId, SongLabCardId } from '@/types/song-lab';

interface Path {
  d: string;
  kind: 'edge' | 'route' | 'drop' | 'rail';
}
interface Label {
  text: string;
  x: number;
  y: number;
  kind: 'chip' | 'locked' | 'route';
  edge?: MakingCardId;
}
interface Layout {
  width: number;
  height: number;
  paths: Path[];
  labels: Label[];
}

const STROKE: Record<Path['kind'], React.SVGProps<SVGPathElement>> = {
  edge: { stroke: 'var(--sl-ink)', strokeWidth: 2.5, markerEnd: 'url(#sl-ah)' },
  route: { stroke: 'var(--sl-brand)', strokeWidth: 2.5, strokeDasharray: '6 5', markerEnd: 'url(#sl-ah)' },
  drop: { stroke: 'var(--sl-green)', strokeWidth: 2.5, strokeDasharray: '3 5', markerEnd: 'url(#sl-ah)' },
  rail: { stroke: 'var(--sl-rail)', strokeWidth: 2.5, opacity: 0.8 },
};

function measure(inner: HTMLElement, learningOpen: boolean): Layout | null {
  const base = inner.getBoundingClientRect();
  // The board may sit inside a zoomed canvas: measure in unscaled board pixels.
  const scale = inner.offsetWidth ? base.width / inner.offsetWidth : 1;
  const card = (id: SongLabCardId) => inner.querySelector<HTMLElement>(`[data-card="${id}"]`);
  const rel = (el: HTMLElement | null | undefined) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: (r.left - base.left) / scale, y: (r.top - base.top) / scale, w: r.width / scale, h: r.height / scale };
  };
  const paths: Path[] = [];
  const labels: Label[] = [];

  for (const [a, b, text] of EDGES) {
    const A = rel(card(a));
    const B = rel(card(b));
    if (!A || !B) return null;
    const y = Math.min(A.y, B.y) + 50;
    paths.push({ kind: 'edge', d: `M${A.x + A.w + 4} ${y}H${B.x - 6}` });
    labels.push({ kind: 'chip', text, x: (A.x + A.w + B.x) / 2, y: y - 6, edge: a });
  }

  // The lyrics, routed under the lane into the diffusion model.
  const L = rel(card('lyrics'));
  const D = rel(card('diffusion'));
  if (L && D) {
    const bottom = Math.max(...(['lyrics', 'planner', 'diffusion'] as const).map((id) => {
      const r = rel(card(id));
      return r ? r.y + r.h : 0;
    })) + 26;
    paths.push({ kind: 'route', d: `M${L.x + L.w / 2} ${L.y + L.h + 4}V${bottom}H${D.x + D.w / 2}V${D.y + D.h + 8}` });
    labels.push({ kind: 'route', text: LYRICS_ROUTE_LABEL, x: (L.x + L.w / 2 + D.x + D.w / 2) / 2, y: bottom + 4 });
  }

  if (learningOpen) {
    for (const [a, b, text] of DROPS) {
      const A = rel(card(a)?.parentElement);
      const B = rel(card(b));
      if (!A || !B) continue;
      const x = B.x + B.w / 2;
      const y1 = A.y + A.h - 8;
      const y2 = B.y - 6;
      paths.push({ kind: 'drop', d: `M${x} ${y1}V${y2}` });
      labels.push({ kind: 'locked', text, x, y: (y1 + y2) / 2 });
    }
    // Examples rail into the cards that learned from the example songs.
    const E = rel(card('examples'));
    const cell = rel(card('examples')?.parentElement);
    const targets = (['learnSlices', 'learnCleanup', 'learnCompress'] as const).map((id) => rel(card(id))).filter(Boolean) as NonNullable<ReturnType<typeof rel>>[];
    if (E && cell && targets.length) {
      const ry = cell.y + 12;
      const last = Math.max(...targets.map((r) => r.x + r.w / 2));
      paths.push({ kind: 'rail', d: `M${E.x + E.w / 2} ${E.y - 2}V${ry}H${last}` });
      for (const r of targets) paths.push({ kind: 'rail', d: `M${r.x + r.w / 2} ${ry}V${r.y - 6}` });
    }
  }

  return { width: inner.offsetWidth, height: inner.offsetHeight, paths, labels };
}

/**
 * The SVG overlay of arrows and the labels on them. Re-measures whenever the
 * board or any card changes size (a More toggle, lyrics growing, a resize).
 */
export function Wires({ innerRef, learningOpen, poppedEdge }: { innerRef: React.RefObject<HTMLDivElement | null>; learningOpen: boolean; poppedEdge: MakingCardId | null }) {
  const [layout, setLayout] = useState<Layout | null>(null);

  const update = useCallback(() => {
    const inner = innerRef.current;
    if (inner) setLayout(measure(inner, learningOpen));
  }, [innerRef, learningOpen]);

  useLayoutEffect(update, [update]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(inner);
    inner.querySelectorAll('[data-card]').forEach((el) => ro.observe(el));
    window.addEventListener('resize', schedule);
    // Fonts loading late changes card heights.
    void document.fonts?.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [innerRef, update, learningOpen]);

  if (!layout) return null;
  return (
    <>
      <svg className="sl-wires" aria-hidden="true" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} data-testid="sl-wires">
        <defs>
          <marker id="sl-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M1 1L9 5L1 9z" fill="context-stroke" />
          </marker>
        </defs>
        {layout.paths.map((p, i) => <path key={i} d={p.d} fill="none" data-kind={p.kind} {...STROKE[p.kind]} />)}
      </svg>
      {layout.labels.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={l.kind === 'chip' ? `sl-chip-on${l.edge === poppedEdge ? ' sl-pop' : ''}` : l.kind === 'locked' ? 'sl-lockedlbl' : 'sl-routelbl'}
          style={{ left: l.x, top: l.y }}
        >
          {l.text}
        </span>
      ))}
    </>
  );
}
