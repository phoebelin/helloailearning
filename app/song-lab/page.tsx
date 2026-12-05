'use client';

/**
 * /song-lab — "open it up" for AI songs (PRD 0006, Phase 1). Everything runs
 * in the browser with toy models; no server calls, no API keys.
 */

import React from 'react';
import { SongLab } from '@/components/song-lab/song-lab-board';

export default function SongLabPage() {
  return (
    <main className="min-h-screen">
      <SongLab className="min-h-screen" />
    </main>
  );
}
