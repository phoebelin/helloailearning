'use client';

import React, { useState } from 'react';
import { ModelCard } from '../model-card';
import { PracticeTrainer } from '../practice-trainer';
import { MiniCode } from '../code-tile';
import { LabButton } from '../lab-button';
import { useCanvasDraw } from '../use-canvas-draw';
import { useSongLab } from '@/lib/context/song-lab-context';
import { EXAMPLE_SONGS, PRACTICE_CODE_LINES, PRACTICE_WORD_LINES } from '@/lib/data/song-lab-data';
import { CLEANUP_COPY, COMPRESS_COPY, SLICES_COPY } from '@/lib/data/song-lab-copy';
import { codeId } from '@/lib/song-lab/planner';
import { barkAudio, compressedCopy, exampleSongAudio, noteBlip } from '@/lib/song-lab/synth';
import { playSamples } from '@/lib/song-lab/audio-player';
import { CLEAN_COLS, CLEAN_ROWS, cleanupFrame, compressFrame, practiseCleanup, practiseCompress } from '@/lib/song-lab/grid';
import type { AudioCode } from '@/types/song-lab';

// ---------------------------------------------------------------------------
// Learning to guess words / codes
// ---------------------------------------------------------------------------

export function LearnWordsCard() {
  return (
    <ModelCard id="learnWords">
      <PracticeTrainer lines={PRACTICE_WORD_LINES} show={(w) => w} unit="word" testId="sl-trainer-words" />
    </ModelCard>
  );
}

export function LearnCodesCard() {
  return (
    <ModelCard id="learnCodes">
      <PracticeTrainer lines={PRACTICE_CODE_LINES} show={(w) => <MiniCode degree={Number(w.slice(1))} />} unit="code" testId="sl-trainer-codes" />
    </ModelCard>
  );
}

// ---------------------------------------------------------------------------
// Turning songs into codes
// ---------------------------------------------------------------------------

/** Summer Road's first 10 notes, each cut into a "note starts" and a "note holds" slice. */
const SLICES: AudioCode[] = EXAMPLE_SONGS[0].melody.slice(0, 10).flatMap((d) => [
  { kind: 'hit' as const, degree: d },
  { kind: 'hold' as const, degree: d },
]);

function Squiggle({ code }: { code: AudioCode }) {
  const hit = code.kind === 'hit';
  const d = Array.from({ length: 11 }, (_, j) => `${j ? 'L' : 'M'}${j * 2} ${17 + Math.sin(j * (1 + code.degree * 0.35) + (hit ? 0 : 1)) * (hit ? 11 : 6)}`).join(' ');
  return (
    <svg viewBox="0 0 20 34" aria-hidden="true">
      <path d={d} fill="none" stroke="var(--sl-green)" strokeWidth="1.6" />
    </svg>
  );
}

export function LearnSlicesCard() {
  const [coded, setCoded] = useState(false);
  const [twin, setTwin] = useState<number | null>(null);

  const tap = (c: AudioCode) => {
    playSamples(noteBlip(c.degree, 523.25));
    if (coded) setTwin(codeId(c));
  };

  return (
    <ModelCard id="learnSlices" footNote={coded ? SLICES_COPY.twins : SLICES_COPY.tapToHear}>
      <div className="sl-tiles" data-testid="sl-slices">
        {SLICES.map((c, i) => {
          const id = codeId(c);
          return (
            <button
              key={i}
              type="button"
              className={`sl-tile${coded && twin === id ? ' sl-hl' : ''}`}
              aria-label={coded ? `Slice ${i + 1}, code ${id}` : `Slice ${i + 1}`}
              onClick={() => tap(c)}
              style={coded ? { background: `hsl(${(id * 37) % 360} 70% 88%)`, color: '#1b1a1f' } : undefined}
            >
              <Squiggle code={c} />
              <span>{coded ? String(id).slice(0, 2) : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="sl-row">
        <LabButton main small onClick={() => setCoded(true)}>{SLICES_COPY.giveCodes}</LabButton>
        <LabButton small onClick={() => { setCoded(false); setTwin(null); }}>{SLICES_COPY.undo}</LabButton>
      </div>
    </ModelCard>
  );
}

// ---------------------------------------------------------------------------
// Learning to clean up noise
// ---------------------------------------------------------------------------

function GridPanel({ values, mistakes, label }: { values: number[][]; mistakes?: boolean[][]; label: string }) {
  const ref = useCanvasDraw(
    ({ ctx, width, height, color }) => {
      const cw = width / CLEAN_COLS;
      const ch = height / CLEAN_ROWS;
      const green = color('--sl-green');
      const red = color('--sl-red');
      for (let c = 0; c < CLEAN_COLS; c++) {
        for (let r = 0; r < CLEAN_ROWS; r++) {
          const x = c * cw;
          const y = height - (r + 1) * ch;
          ctx.fillStyle = green;
          ctx.globalAlpha = Math.min(1, values[r][c]);
          ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
          if (mistakes?.[r][c]) {
            ctx.globalAlpha = 1;
            ctx.strokeStyle = red;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
          }
        }
      }
      ctx.globalAlpha = 1;
    },
    [values, mistakes]
  );
  return <canvas ref={ref} role="img" aria-label={label} />;
}

export function LearnCleanupCard() {
  const { reducedMotion } = useSongLab();
  const [skill, setSkill] = useState(0);
  const [tries, setTries] = useState(0);
  const [noise, setNoise] = useState(0.6);
  const [seed, setSeed] = useState(1);
  const [step, setStep] = useState(-1);
  const frame = React.useMemo(() => cleanupFrame(skill, noise, seed), [skill, noise, seed]);
  const timer = React.useRef<ReturnType<typeof setInterval> | null>(null);
  React.useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const once = () => {
    if (timer.current) clearInterval(timer.current);
    if (reducedMotion) {
      setSeed((x) => x + 1);
      setSkill((k) => practiseCleanup(k));
      setTries((t) => t + 1);
      return;
    }
    let i = 0;
    timer.current = setInterval(() => {
      setStep(i < 5 ? i : -1);
      if (i === 1) setSeed((x) => x + 1);
      if (i === 4) {
        setSkill((k) => practiseCleanup(k));
        setTries((t) => t + 1);
      }
      i++;
      if (i > 5 && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    }, 380);
  };

  const pct = Math.round(frame.match * 100);
  return (
    <ModelCard id="learnCleanup" footNote={CLEANUP_COPY.status(tries, frame.misses)}>
      <div className="sl-steps" aria-hidden="true">
        {CLEANUP_COPY.steps.map((s, i) => <span key={s} className={i === step ? 'sl-now' : undefined}>{s}</span>)}
      </div>
      <div className="sl-trio">
        <div><div className="sl-fig"><GridPanel values={frame.real} label={CLEANUP_COPY.panelLabels[0]} /></div>{CLEANUP_COPY.panels[0]}</div>
        <div><div className="sl-fig"><GridPanel values={frame.noisy} label={CLEANUP_COPY.panelLabels[1]} /></div>{CLEANUP_COPY.panels[1]}</div>
        <div><div className="sl-fig"><GridPanel values={frame.guess} mistakes={frame.mistakes} label={CLEANUP_COPY.panelLabels[2]} /></div>{CLEANUP_COPY.panels[2]}</div>
      </div>
      <div className="sl-ctl">
        <label htmlFor="sl-noise">{CLEANUP_COPY.noise}</label>
        <input id="sl-noise" className="sl-range" type="range" min={0.2} max={1} step={0.1} value={noise} onChange={(e) => setNoise(Number(e.target.value))} />
        <output htmlFor="sl-noise">{Math.round(noise * 100)}%</output>
      </div>
      <div className="sl-match">
        <span>{CLEANUP_COPY.match}</span>
        <span className="sl-t" role="meter" aria-label={CLEANUP_COPY.match} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></span>
        <output data-testid="sl-cleanup-match">{pct}%</output>
      </div>
      <div className="sl-row">
        <LabButton main small onClick={once}>{CLEANUP_COPY.once}</LabButton>
        <LabButton small onClick={() => { setSkill((k) => practiseCleanup(k, 100)); setTries((t) => t + 100); setSeed((x) => x + 100); }}>{CLEANUP_COPY.hundred}</LabButton>
        <LabButton small onClick={() => { setSkill(0); setTries(0); setSeed(1); }}>{CLEANUP_COPY.reset}</LabButton>
      </div>
    </ModelCard>
  );
}

// ---------------------------------------------------------------------------
// Learning to compress sound
// ---------------------------------------------------------------------------

export function LearnCompressCard() {
  const [skill, setSkill] = useState(0);
  const [tries, setTries] = useState(0);
  const [bark, setBark] = useState(false);
  const frame = React.useMemo(() => compressFrame(skill, bark), [skill, bark]);

  const ref = useCanvasDraw(
    ({ ctx, width: W, height: H, color }) => {
      const { original: o, copy: rc } = frame;
      const n = o.length;
      const Y = (v: number) => H / 2 - v * H * 0.42;
      const px = (i: number) => (i / (n - 1)) * W;
      ctx.fillStyle = color('--sl-red');
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < n - 1; i++) {
        ctx.beginPath();
        ctx.moveTo(px(i), Y(o[i]));
        ctx.lineTo(px(i + 1), Y(o[i + 1]));
        ctx.lineTo(px(i + 1), Y(rc[i + 1]));
        ctx.lineTo(px(i), Y(rc[i]));
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const line = (a: number[], c: string, w: number) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        a.forEach((v, i) => (i ? ctx.lineTo(px(i), Y(v)) : ctx.moveTo(px(i), Y(v))));
        ctx.stroke();
      };
      line(o, color('--sl-grey'), 2);
      line(rc, color('--sl-green'), 2.5);
    },
    [frame]
  );

  const original = () => (bark ? barkAudio() : exampleSongAudio(EXAMPLE_SONGS[0]));
  const effSkill = bark ? skill * 0.3 : skill;
  const pct = Math.round(frame.match * 100);

  return (
    <ModelCard id="learnCompress" footNote={COMPRESS_COPY.status(tries, bark)}>
      <div className="sl-fig"><canvas ref={ref} role="img" aria-label={COMPRESS_COPY.canvasLabel} /></div>
      <div className="sl-legend" aria-hidden="true">
        <span><b style={{ background: 'var(--sl-grey)' }} />{COMPRESS_COPY.legend.original}</span>
        <span><b style={{ background: 'var(--sl-green)' }} />{COMPRESS_COPY.legend.copy}</span>
        <span><b style={{ background: 'var(--sl-red)', opacity: 0.5 }} />{COMPRESS_COPY.legend.diff}</span>
      </div>
      <div className="sl-match">
        <span>{COMPRESS_COPY.match}</span>
        <span className="sl-t" role="meter" aria-label={COMPRESS_COPY.match} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></span>
        <output data-testid="sl-compress-match">{pct}%</output>
      </div>
      <div className="sl-row">
        <LabButton main small onClick={() => { setSkill((k) => practiseCompress(k)); setTries((t) => t + 1); }}>{COMPRESS_COPY.once}</LabButton>
        <LabButton small onClick={() => { setSkill((k) => practiseCompress(k, 100)); setTries((t) => t + 100); }}>{COMPRESS_COPY.hundred}</LabButton>
        <LabButton small onClick={() => { setSkill(0); setTries(0); }}>{COMPRESS_COPY.reset}</LabButton>
      </div>
      <div className="sl-row" style={{ marginTop: 8 }}>
        <LabButton small onClick={() => playSamples(original())}>{COMPRESS_COPY.hearOriginal}</LabButton>
        <LabButton small onClick={() => playSamples(compressedCopy(original(), effSkill))}>{COMPRESS_COPY.hearCopy}</LabButton>
        <LabButton small aria-pressed={bark} onClick={() => setBark((b) => !b)}>{bark ? COMPRESS_COPY.backToMusic : COMPRESS_COPY.bark}</LabButton>
      </div>
    </ModelCard>
  );
}
