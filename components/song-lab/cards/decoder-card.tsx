'use client';

import React, { useMemo, useState } from 'react';
import { ModelCard } from '../model-card';
import { LabButton } from '../lab-button';
import { useCanvasDraw } from '../use-canvas-draw';
import { useSongLab } from '@/lib/context/song-lab-context';
import { rawGridValues } from '@/lib/song-lab/grid';
import { rawGridAudio, renderSong, SAMPLE_RATE, SONG_SECONDS } from '@/lib/song-lab/synth';
import { playSamples } from '@/lib/song-lab/audio-player';
import { CODE_COUNT } from '@/lib/data/song-lab-data';
import { DECODER_COPY } from '@/lib/data/song-lab-copy';

/** Zoom 0..100 → how many samples are on screen (whole song → 30 numbers), centred a little into the song. */
function view(n: number, zoom: number) {
  const win = Math.max(30, Math.round(n * (30 / n) ** (zoom / 100)));
  const start = Math.max(0, Math.min(n - win, Math.floor(0.62 * SAMPLE_RATE) - Math.floor(win / 2)));
  return { win, start };
}

export function DecoderCard() {
  const { codes, notes, spec, seed } = useSongLab();
  const [zoom, setZoom] = useState(0);
  const samples = useMemo(() => renderSong(codes, spec, seed), [codes, spec, seed]);
  const { win, start } = view(samples.length, zoom);

  const canvasRef = useCanvasDraw(
    ({ ctx, width: W, height: H, color }) => {
      const d = samples;
      const brand = color('--sl-brand');
      ctx.fillStyle = brand;
      ctx.strokeStyle = brand;
      ctx.lineWidth = 2;
      const y = (v: number) => H / 2 - v * H * 0.45;
      if (win > W * 2) {
        for (let px = 0; px < W; px++) {
          let lo = 1;
          let hi = -1;
          for (let k = start + Math.floor((px * win) / W); k < start + Math.floor(((px + 1) * win) / W); k++) {
            lo = Math.min(lo, d[k]);
            hi = Math.max(hi, d[k]);
          }
          ctx.fillRect(px, y(hi), 1, Math.max(1, (hi - lo) * H * 0.45));
        }
      } else {
        ctx.beginPath();
        for (let k = 0; k < win; k++) {
          const px = (k * W) / (win - 1);
          if (k) ctx.lineTo(px, y(d[start + k]));
          else ctx.moveTo(px, y(d[start + k]));
        }
        ctx.stroke();
        if (win <= 60) {
          for (let k = 0; k < win; k++) {
            ctx.beginPath();
            ctx.arc((k * W) / (win - 1), y(d[start + k]), 2.5, 0, 7);
            ctx.fill();
          }
        }
      }
    },
    [samples, win, start]
  );

  const zoomLabel = win > SAMPLE_RATE ? `${(win / SAMPLE_RATE).toFixed(1)} s` : `${win} nums`;
  const nums =
    win <= 300
      ? `${Array.from(samples.slice(start, start + 8)).map((v) => v.toFixed(2)).join('  ')} …`
      : DECODER_COPY.summary(samples.length, samples.length / SAMPLE_RATE);

  return (
    <ModelCard id="decoder">
      <div className="sl-fig">
        <canvas ref={canvasRef} role="img" aria-label={DECODER_COPY.waveLabel} />
      </div>
      <div className="sl-ctl">
        <label htmlFor="sl-zoom">{DECODER_COPY.zoom}</label>
        <input id="sl-zoom" className="sl-range" type="range" min={0} max={100} step={1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        <output htmlFor="sl-zoom">{zoomLabel}</output>
      </div>
      <div className="sl-simp sl-nums" data-testid="sl-nums">{nums}</div>
      <div className="sl-row">
        <LabButton main small onClick={() => playSamples(samples)}>{DECODER_COPY.playDecoded}</LabButton>
        <LabButton small onClick={() => playSamples(rawGridAudio(rawGridValues(notes, CODE_COUNT, seed), SONG_SECONDS))}>
          {DECODER_COPY.playRaw}
        </LabButton>
      </div>
    </ModelCard>
  );
}
