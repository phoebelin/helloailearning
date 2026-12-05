'use client';

/**
 * Song Lab (PRD 0006) state: the making lane (prompt → lyrics → planner →
 * diffusion → decoder → song) plus board UI (learning lane open, highlighted
 * card, status line). The learning-lane toys keep their own local state.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CODE_COUNT, DEFAULT_PROMPT, ROUNDS } from '@/lib/data/song-lab-data';
import { readPrompt } from '@/lib/song-lab/prompt-reader';
import { candidates, sample, writeLyrics } from '@/lib/song-lab/lyrics-model';
import { guessSpec, notesOf, writeCodes } from '@/lib/song-lab/planner';
import { rngOf } from '@/lib/song-lab/rng';
import type { AudioCode, LyricToken, Note, PromptIntent, SongLabCardId, SongSpec } from '@/types/song-lab';

const PROMPT_DEBOUNCE_MS = 250;
const WRITE_STEP_MS = 180;
const TUNE_STEP_MS = 120;

interface SongLabContextValue {
  prompt: string;
  setPrompt: (p: string, opts?: { immediate?: boolean }) => void;
  intent: PromptIntent;

  // Lyrics
  tokens: LyricToken[];
  temperature: number;
  setTemperature: (t: number) => void;
  pickToken: (t: LyricToken) => void;
  letItPick: () => void;
  /** Write until it guesses the end; `fromScratch` clears the lyrics first. */
  writeRest: (opts?: { fromScratch?: boolean }) => void;
  startOver: () => void;
  isWriting: boolean;

  // Planner
  spec: SongSpec;
  codes: AudioCode[];
  notes: Note[];
  /** How many codes are shown (animates during "Write the tune"). */
  shownCodes: number;
  writeTune: () => void;
  guessAgain: () => void;

  // Diffusion
  seed: number;
  round: number;
  setRound: (r: number) => void;
  /** Animate rounds 0 → 8, one every `stepMs`. */
  animateRounds: (stepMs: number) => void;
  newDiceRoll: () => number;

  // Board
  reducedMotion: boolean;
  learningOpen: boolean;
  setLearningOpen: (open: boolean) => void;
  activeCard: SongLabCardId | null;
  flashCard: (id: SongLabCardId | null, ms?: number) => void;
  status: string;
  setStatus: (s: string) => void;
}

const SongLabContext = createContext<SongLabContextValue | null>(null);

export function useSongLab(): SongLabContextValue {
  const v = useContext(SongLabContext);
  if (!v) throw new Error('useSongLab must be used inside SongLabProvider');
  return v;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Everything derived from a prompt: written fresh whenever the prompt changes. */
function buildFromPrompt(prompt: string, specSeed: number) {
  const intent = readPrompt(prompt);
  const tokens = writeLyrics(intent.topic, 1, rngOf(7 + intent.topic.length));
  const spec = guessSpec(intent, specSeed);
  const codes = writeCodes(spec, specSeed, intent);
  return { intent, tokens, spec, codes };
}

export function SongLabProvider({ children, initialPrompt }: { children: React.ReactNode; initialPrompt?: string }) {
  const reducedMotion = usePrefersReducedMotion();
  const first = useMemo(() => buildFromPrompt(initialPrompt?.trim() || DEFAULT_PROMPT, 1), [initialPrompt]);

  const [prompt, setPromptText] = useState(initialPrompt?.trim() || DEFAULT_PROMPT);
  const [intent, setIntent] = useState<PromptIntent>(first.intent);
  const [tokens, setTokens] = useState<LyricToken[]>(first.tokens);
  const [temperature, setTemperature] = useState(1);
  const [specSeed, setSpecSeed] = useState(1);
  const [spec, setSpec] = useState<SongSpec>(first.spec);
  const [codes, setCodes] = useState<AudioCode[]>(first.codes);
  const [shownCodes, setShownCodes] = useState(CODE_COUNT);
  const [seed, setSeed] = useState(3);
  const [round, setRoundState] = useState(ROUNDS);
  const [isWriting, setIsWriting] = useState(false);
  const [learningOpen, setLearningOpen] = useState(true);
  const [activeCard, setActiveCard] = useState<SongLabCardId | null>(null);
  const [status, setStatus] = useState('');

  // Timers: one per animation, cleared when replaced or on unmount.
  const timers = useRef<Record<string, ReturnType<typeof setInterval> | ReturnType<typeof setTimeout> | undefined>>({});
  const clearTimer = (name: string) => {
    const t = timers.current[name];
    if (t !== undefined) {
      clearInterval(t as ReturnType<typeof setInterval>);
      clearTimeout(t as ReturnType<typeof setTimeout>);
    }
    timers.current[name] = undefined;
  };
  useEffect(() => {
    const all = timers.current;
    return () => Object.keys(all).forEach((k) => {
      clearInterval(all[k] as ReturnType<typeof setInterval>);
      clearTimeout(all[k] as ReturnType<typeof setTimeout>);
    });
  }, []);

  // Latest values for timer callbacks.
  const live = useRef({ tokens, temperature, intent });
  live.current = { tokens, temperature, intent };

  const applyPrompt = useCallback((p: string) => {
    clearTimer('write');
    clearTimer('tune');
    setIsWriting(false);
    const next = buildFromPrompt(p, 1);
    setIntent(next.intent);
    setTokens(next.tokens);
    setSpecSeed(1);
    setSpec(next.spec);
    setCodes(next.codes);
    setShownCodes(CODE_COUNT);
  }, []);

  const setPrompt = useCallback(
    (p: string, opts?: { immediate?: boolean }) => {
      setPromptText(p);
      clearTimer('prompt');
      if (opts?.immediate) applyPrompt(p);
      else timers.current.prompt = setTimeout(() => applyPrompt(p), PROMPT_DEBOUNCE_MS);
    },
    [applyPrompt]
  );

  // ---- Lyrics ----
  const pickToken = useCallback((t: LyricToken) => {
    clearTimer('write');
    setIsWriting(false);
    setTokens((cur) => (candidates(cur, live.current.intent.topic).length ? [...cur, t] : cur));
  }, []);

  const letItPick = useCallback(() => {
    clearTimer('write');
    setIsWriting(false);
    setTokens((cur) => {
      const c = candidates(cur, live.current.intent.topic);
      return c.length ? [...cur, sample(c, live.current.temperature)] : cur;
    });
  }, []);

  const writeRest = useCallback((opts?: { fromScratch?: boolean }) => {
    clearTimer('write');
    if (opts?.fromScratch) {
      live.current.tokens = [];
      setTokens([]);
    }
    const step = (cur: LyricToken[]) => {
      const c = candidates(cur, live.current.intent.topic);
      return c.length ? [...cur, sample(c, live.current.temperature)] : null;
    };
    if (reducedMotion) {
      let cur = live.current.tokens;
      for (let n = step(cur); n; n = step(cur)) cur = n;
      setTokens(cur);
      return;
    }
    setIsWriting(true);
    timers.current.write = setInterval(() => {
      const n = step(live.current.tokens);
      if (!n) {
        clearTimer('write');
        setIsWriting(false);
        return;
      }
      live.current.tokens = n;
      setTokens(n);
    }, WRITE_STEP_MS);
  }, [reducedMotion]);

  const startOver = useCallback(() => {
    clearTimer('write');
    setIsWriting(false);
    setTokens([]);
  }, []);

  // ---- Planner ----
  const writeTune = useCallback(() => {
    clearTimer('tune');
    if (reducedMotion) {
      setShownCodes(CODE_COUNT);
      return;
    }
    let shown = 0;
    setShownCodes(0);
    timers.current.tune = setInterval(() => {
      shown++;
      setShownCodes(shown);
      if (shown >= CODE_COUNT) clearTimer('tune');
    }, TUNE_STEP_MS);
  }, [reducedMotion]);

  const guessAgain = useCallback(() => {
    clearTimer('tune');
    const nextSeed = specSeed + 1;
    const s = guessSpec(intent, nextSeed);
    setSpecSeed(nextSeed);
    setSpec(s);
    setCodes(writeCodes(s, nextSeed, intent));
    setShownCodes(CODE_COUNT);
  }, [intent, specSeed]);

  // ---- Diffusion ----
  const setRound = useCallback((r: number) => {
    clearTimer('rounds');
    setRoundState(r);
  }, []);

  const animateRounds = useCallback(
    (stepMs: number) => {
      clearTimer('rounds');
      if (reducedMotion) {
        setRoundState(ROUNDS);
        return;
      }
      let r = 0;
      setRoundState(0);
      timers.current.rounds = setInterval(() => {
        r++;
        setRoundState(r);
        if (r >= ROUNDS) clearTimer('rounds');
      }, stepMs);
    },
    [reducedMotion]
  );

  const newDiceRoll = useCallback(() => {
    const s = 1 + Math.floor(Math.random() * 9999);
    setSeed(s);
    return s;
  }, []);

  // ---- Board ----
  const flashCard = useCallback((id: SongLabCardId | null, ms?: number) => {
    clearTimer('flash');
    setActiveCard(id);
    if (id && ms) timers.current.flash = setTimeout(() => setActiveCard(null), ms);
  }, []);

  const notes = useMemo(() => notesOf(codes), [codes]);

  const value = useMemo<SongLabContextValue>(
    () => ({
      prompt,
      setPrompt,
      intent,
      tokens,
      temperature,
      setTemperature,
      pickToken,
      letItPick,
      writeRest,
      startOver,
      isWriting,
      spec,
      codes,
      notes,
      shownCodes,
      writeTune,
      guessAgain,
      seed,
      round,
      setRound,
      animateRounds,
      newDiceRoll,
      reducedMotion,
      learningOpen,
      setLearningOpen,
      activeCard,
      flashCard,
      status,
      setStatus,
    }),
    [prompt, setPrompt, intent, tokens, temperature, pickToken, letItPick, writeRest, startOver, isWriting, spec, codes, notes, shownCodes, writeTune, guessAgain, seed, round, setRound, animateRounds, newDiceRoll, reducedMotion, learningOpen, activeCard, flashCard, status]
  );

  return <SongLabContext.Provider value={value}>{children}</SongLabContext.Provider>;
}
