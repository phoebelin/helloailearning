'use client';

import React from 'react';
import Link from 'next/link';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Minus, Plus, Locate, RotateCcw, Home } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';

/** Bottom-left controls: home, zoom, reset view, start over. */
export function CanvasToolbar() {
  const { viewport, zoomBy, resetView, startOver } = useCanvas();
  return (
    <div className="absolute left-6 top-6 z-30 flex items-center gap-1 rounded-xl border border-hairline bg-white p-1 shadow-md" data-testid="canvas-toolbar">
      <Link href="/" aria-label="Back to home" title="Back to home" className="flex h-8 w-8 items-center justify-center rounded-lg text-fg hover:bg-fill">
        <Home size={16} />
      </Link>
      <IconButton icon={<Minus size={16} />} label="Zoom out" tooltip="Zoom out" variant="ghost" size="sm" onClick={() => zoomBy(1 / 1.2)} />
      <span className="w-12 text-center text-xs tabular-nums text-fg-muted" data-testid="canvas-zoom">
        {Math.round(viewport.zoom * 100)}%
      </span>
      <IconButton icon={<Plus size={16} />} label="Zoom in" tooltip="Zoom in" variant="ghost" size="sm" onClick={() => zoomBy(1.2)} />
      <IconButton icon={<Locate size={16} />} label="Reset view" tooltip="Reset view" variant="ghost" size="sm" onClick={resetView} />
      <IconButton
        icon={<RotateCcw size={16} />}
        label="Start over"
        tooltip="Start over (clears this canvas)"
        variant="ghost"
        size="sm"
        onClick={() => {
          if (window.confirm('Start over? This clears every card and song on this canvas.')) startOver();
        }}
      />
    </div>
  );
}
