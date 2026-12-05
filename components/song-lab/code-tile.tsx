'use client';

import React from 'react';
import type { AudioCode } from '@/types/song-lab';
import { codeId } from '@/lib/song-lab/planner';

/** A tiny pitch drawing for one code: a bar at its pitch, a dot where a note starts, dashes for a rest. */
export function CodeGlyph({ code, height = 34 }: { code: AudioCode; height?: number }) {
  if (code.kind === 'rest') {
    return (
      <svg viewBox={`0 0 20 ${height}`} aria-hidden="true">
        <path d={`M2 ${height / 2}h16`} stroke="currentColor" strokeDasharray="2 3" opacity=".5" />
      </svg>
    );
  }
  const y = height - 5 - (Math.max(0, Math.min(11, code.degree)) * (height - 10)) / 11;
  const hit = code.kind === 'hit';
  return (
    <svg viewBox={`0 0 20 ${height}`} aria-hidden="true">
      <path d={`M${hit ? 4 : 0} ${y}H20`} stroke="var(--sl-brand)" strokeWidth="4" />
      {hit && <circle cx="4" cy={y} r="3" fill="currentColor" />}
    </svg>
  );
}

/** Code number as shown on tiles (first two digits; the full number is in the label). */
export const shortCode = (c: AudioCode) => String(codeId(c)).slice(0, 2);

/** Small inline code tile, used where a word would go in the code-guessing practice. */
export function MiniCode({ degree }: { degree: number }) {
  const code: AudioCode = { kind: 'hit', degree };
  return (
    <span className="sl-mini" aria-label={`code ${codeId(code)}`}>
      <CodeGlyph code={code} height={24} />
      {shortCode(code)}
    </span>
  );
}
