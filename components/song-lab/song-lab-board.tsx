'use client';

import React, { useContext, useEffect, useRef, useState } from 'react';
import './song-lab.css';
import { fredoka } from './fonts';
import { Wires } from './wires';
import { LabButton } from './lab-button';
import { scrollReveal, SongLabRevealContext, SongLabThemeContext, type RevealCard } from './use-canvas-draw';
import { PromptCard } from './cards/prompt-card';
import { LyricsCard } from './cards/lyrics-card';
import { PlannerCard } from './cards/planner-card';
import { DiffusionCard } from './cards/diffusion-card';
import { DecoderCard } from './cards/decoder-card';
import { SongCard } from './cards/song-card';
import { ExamplesCard } from './cards/examples-card';
import { LearnCleanupCard, LearnCodesCard, LearnCompressCard, LearnSlicesCard, LearnWordsCard } from './cards/learning-cards';
import { SongLabProvider, useSongLab } from '@/lib/context/song-lab-context';
import { LANE_COPY, SONG_LAB_HEADER, WATCH_STEPS } from '@/lib/data/song-lab-copy';
import { stopAudio } from '@/lib/song-lab/audio-player';
import type { MakingCardId } from '@/types/song-lab';

const WATCH_GAP_MS = 1800;
const WATCH_GAP_REDUCED_MS = 300;

function useDarkMode(theme: 'auto' | 'light'): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (theme !== 'auto') return setDark(false);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const check = () => setDark(mq.matches || document.documentElement.classList.contains('dark'));
    check();
    mq.addEventListener('change', check);
    return () => mq.removeEventListener('change', check);
  }, [theme]);
  return dark;
}

/** "Watch a song get made": highlight each making card in turn and run its animation. */
function useWatch(innerRef: React.RefObject<HTMLDivElement | null>, setPopped: (e: MakingCardId | null) => void) {
  const { flashCard, setStatus, writeRest, writeTune, animateRounds, reducedMotion } = useSongLab();
  const reveal = useContext(SongLabRevealContext);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fns = useRef({ writeRest, writeTune, animateRounds });
  fns.current = { writeRest, writeTune, animateRounds };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stopAudio();
    const gap = reducedMotion ? WATCH_GAP_REDUCED_MS : WATCH_GAP_MS;
    WATCH_STEPS.forEach(([id, msg], i) => {
      timers.current.push(
        setTimeout(() => {
          flashCard(id);
          setStatus(msg);
          const el = innerRef.current?.querySelector<HTMLElement>(`[data-card="${id}"]`);
          if (el) reveal(el, { smooth: !reducedMotion, block: 'nearest' });
          const prev = WATCH_STEPS[i - 1]?.[0] ?? null;
          setPopped(prev);
          timers.current.push(setTimeout(() => setPopped(null), 350));
          if (id === 'lyrics') fns.current.writeRest({ fromScratch: true });
          if (id === 'planner') fns.current.writeTune();
          if (id === 'diffusion') fns.current.animateRounds(180);
        }, i * gap)
      );
    });
    timers.current.push(setTimeout(() => flashCard(null), WATCH_STEPS.length * gap + 600));
  };
}

function Board({ embedNote, headerExtra }: { embedNote?: React.ReactNode; headerExtra?: React.ReactNode }) {
  const { learningOpen, setLearningOpen, status } = useSongLab();
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [popped, setPopped] = useState<MakingCardId | null>(null);
  const watch = useWatch(innerRef, setPopped);
  useEffect(() => () => stopAudio(), []);

  return (
    <>
      <header className="sl-top">
        <div data-drag-handle>
          <h1>{SONG_LAB_HEADER.title}</h1>
          <p>{SONG_LAB_HEADER.intro}</p>
        </div>
        <div className="sl-row">
          <LabButton main onClick={watch} data-testid="sl-watch">{SONG_LAB_HEADER.watch}</LabButton>
          <LabButton aria-expanded={learningOpen} onClick={() => setLearningOpen(!learningOpen)} data-testid="sl-toggle-learning">
            {learningOpen ? SONG_LAB_HEADER.hideLearning : SONG_LAB_HEADER.showLearning}
          </LabButton>
          {headerExtra}
        </div>
      </header>
      {embedNote && <p className="sl-embed-note">{embedNote}</p>}
      <div className="sl-status" aria-live="polite" data-testid="sl-status">{status}</div>
      <div className="sl-scroll">
        <div className={`sl-inner${learningOpen ? '' : ' sl-collapsed'}`} ref={innerRef}>
          <div className="sl-band sl-band-learn" />
          <div className="sl-lanehead sl-learnhead"><h2>{LANE_COPY.learn.title}</h2><p>{LANE_COPY.learn.sub}</p></div>
          <div className="sl-band sl-band-make" />
          <div className="sl-lanehead sl-makehead"><h2>{LANE_COPY.make.title}</h2><p>{LANE_COPY.make.sub}</p></div>
          <Wires innerRef={innerRef} learningOpen={learningOpen} poppedEdge={popped} />

          {/* How the models learned */}
          <div className="sl-cell sl-learn" style={{ gridColumn: 1 }}><ExamplesCard /></div>
          <div className="sl-cell sl-learn" style={{ gridColumn: 2 }}><LearnWordsCard /></div>
          <div className="sl-cell sl-learn" style={{ gridColumn: 3 }}><LearnSlicesCard /><LearnCodesCard /></div>
          <div className="sl-cell sl-learn" style={{ gridColumn: 4 }}><LearnCleanupCard /></div>
          <div className="sl-cell sl-learn" style={{ gridColumn: 5 }}><LearnCompressCard /></div>

          {/* Making your song */}
          <div className="sl-cell sl-make" style={{ gridColumn: 1 }}><PromptCard /></div>
          <div className="sl-cell sl-make" style={{ gridColumn: 2 }}><LyricsCard /></div>
          <div className="sl-cell sl-make" style={{ gridColumn: 3 }}><PlannerCard /></div>
          <div className="sl-cell sl-make" style={{ gridColumn: 4 }}><DiffusionCard /></div>
          <div className="sl-cell sl-make" style={{ gridColumn: 5 }}><DecoderCard /></div>
          <div className="sl-cell sl-make" style={{ gridColumn: 6 }}><SongCard /></div>
        </div>
      </div>
      <footer className="sl-footer">{SONG_LAB_HEADER.footer}</footer>
    </>
  );
}

interface SongLabProps {
  /** Seeds the prompt card (e.g. from a canvas song). */
  initialPrompt?: string;
  /** 'auto' follows the system theme; the canvas embeds it in light. */
  theme?: 'auto' | 'light';
  /**
   * 'page': its own scrolling page with coloured lane bands.
   * 'canvas': laid out on the canvas, no scrolling, transparent lane bands.
   */
  variant?: 'page' | 'canvas';
  /** How to bring a card into view (the canvas pans instead of scrolling). */
  onRevealCard?: RevealCard;
  /** Shown under the header when opened from somewhere else. */
  embedNote?: React.ReactNode;
  /** Extra header controls (e.g. the canvas's close button). */
  headerExtra?: React.ReactNode;
  className?: string;
}

/** Song Lab: "open it up" for AI songs (PRD 0006). Standalone at /song-lab, embedded by the canvas lightbulb. */
export function SongLab({ initialPrompt, theme = 'auto', variant = 'page', onRevealCard, embedNote, headerExtra, className }: SongLabProps) {
  const dark = useDarkMode(theme);
  const cls = ['song-lab', fredoka.variable, dark && 'sl-dark', variant === 'canvas' && 'sl-canvas', className].filter(Boolean).join(' ');
  return (
    <SongLabThemeContext.Provider value={dark}>
      <SongLabRevealContext.Provider value={onRevealCard ?? scrollReveal}>
        <div className={cls} data-testid="song-lab" data-canvas-pan={variant === 'canvas' || undefined}>
          <SongLabProvider initialPrompt={initialPrompt}>
            <Board embedNote={embedNote} headerExtra={headerExtra} />
          </SongLabProvider>
        </div>
      </SongLabRevealContext.Provider>
    </SongLabThemeContext.Provider>
  );
}
