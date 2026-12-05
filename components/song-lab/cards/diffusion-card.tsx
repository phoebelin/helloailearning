'use client';

import React from 'react';
import { ModelCard } from '../model-card';
import { LabButton } from '../lab-button';
import { useCanvasDraw } from '../use-canvas-draw';
import { useSongLab } from '@/lib/context/song-lab-context';
import { gridValue, GRID_COLS, GRID_ROWS } from '@/lib/song-lab/grid';
import { cleaningSequence, CLEAN_SEGMENT_SECONDS, roundAudio } from '@/lib/song-lab/synth';
import { playSamples } from '@/lib/song-lab/audio-player';
import { CODE_COUNT, ROUNDS } from '@/lib/data/song-lab-data';
import { DIFFUSION_COPY } from '@/lib/data/song-lab-copy';

export function DiffusionCard() {
  const { codes, notes, spec, seed, round, setRound, animateRounds, newDiceRoll } = useSongLab();

  const canvasRef = useCanvasDraw(
    ({ ctx, width, height, color }) => {
      const cw = width / GRID_COLS;
      const ch = height / GRID_ROWS;
      ctx.fillStyle = color('--sl-brand');
      for (let c = 0; c < GRID_COLS; c++) {
        for (let r = 0; r < GRID_ROWS; r++) {
          ctx.globalAlpha = gridValue(notes, CODE_COUNT, seed, r, c, round);
          ctx.fillRect(c * cw + 0.5, height - (r + 1) * ch + 0.5, cw - 1, ch - 1);
        }
      }
      ctx.globalAlpha = 1;
    },
    [notes, seed, round]
  );

  const listen = (s = seed) => {
    playSamples(cleaningSequence(codes, spec, s));
    animateRounds(CLEAN_SEGMENT_SECONDS * 1000);
  };

  return (
    <ModelCard id="diffusion">
      <div className="sl-fig">
        <canvas ref={canvasRef} role="img" aria-label={`${DIFFUSION_COPY.gridLabel}: ${round === 0 ? DIFFUSION_COPY.staticLabel : `round ${round} of ${ROUNDS}`}`} />
      </div>
      <div className="sl-ctl">
        <label htmlFor="sl-round">{DIFFUSION_COPY.round}</label>
        <input id="sl-round" className="sl-range" type="range" min={0} max={ROUNDS} step={1} value={round} onChange={(e) => setRound(Number(e.target.value))} />
        <output htmlFor="sl-round">{round === 0 ? DIFFUSION_COPY.staticLabel : `${round} of ${ROUNDS}`}</output>
      </div>
      <div className="sl-row">
        <LabButton main small onClick={() => listen()}>{DIFFUSION_COPY.listen}</LabButton>
        <LabButton small onClick={() => playSamples(roundAudio(codes, spec, seed, round))}>
          {round === 0 ? DIFFUSION_COPY.hearStatic : DIFFUSION_COPY.hearRound(round)}
        </LabButton>
        <LabButton small onClick={() => listen(newDiceRoll())}>{DIFFUSION_COPY.dice}</LabButton>
      </div>
    </ModelCard>
  );
}
