/**
 * "The grid": the diffusion model's compressed description of sound. These
 * are illustrations, not the real model's numbers (the real grid is 64
 * numbers per frame, 25 frames a second).
 */

import { CODE_SECONDS, ROUNDS } from '@/lib/data/song-lab-data';
import type { Note } from '@/types/song-lab';
import { rngOf } from './rng';

// ---------------------------------------------------------------------------
// Making lane: static → clean
// ---------------------------------------------------------------------------

export const GRID_ROWS = 12;
export const GRID_COLS = 40;

/** One cell (0..1) of the grid at a cleanup round, for a song of `codeCount` codes. */
export function gridValue(notes: Note[], codeCount: number, seed: number, r: number, c: number, round: number): number {
  const t = ((c / GRID_COLS) * codeCount) * CODE_SECONDS;
  let degree: number | null = null;
  for (const n of notes) if (t >= n.start && t < n.start + n.dur) degree = n.degree;
  const target = degree === null ? 0.06 : Math.max(0, 1 - Math.abs(r - degree) * 0.55) * 0.9 + 0.1 * Math.abs(Math.sin(r * 1.3 + c * 0.2));
  const noise = rngOf(seed * 7919 + r * 131 + c)();
  const a = round / ROUNDS;
  return Math.min(1, a * target + (1 - a) * noise);
}

/** The finished grid as -1..1 numbers, column by column (for "play without decoding"). */
export function rawGridValues(notes: Note[], codeCount: number, seed: number): number[] {
  const vals: number[] = [];
  for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) vals.push(gridValue(notes, codeCount, seed, r, c, ROUNDS) * 2 - 1);
  return vals;
}

// ---------------------------------------------------------------------------
// Learning lane: practising cleanup
// ---------------------------------------------------------------------------

export const CLEAN_ROWS = 10;
export const CLEAN_COLS = 24;
const REAL_MELODY = [2, 4, 6, 6, 4, 2, 6, 8];
/** A cell counts as a mistake when its cleanup is this far from the real value. */
export const MISTAKE_THRESHOLD = 0.3;

export function realCell(r: number, c: number): number {
  return Math.max(0, 1 - Math.abs(r - REAL_MELODY[Math.floor(c / 3)]) * 0.5);
}

export interface CleanupFrame {
  real: number[][];
  noisy: number[][];
  guess: number[][];
  mistakes: boolean[][];
  misses: number;
  /** Share of cells within the threshold, 0..1. */
  match: number;
}

export function cleanupFrame(skill: number, noise: number, seed: number): CleanupFrame {
  const q = skill * (1 - 0.35 * noise * (1 - skill));
  const real: number[][] = [];
  const noisy: number[][] = [];
  const guess: number[][] = [];
  const mistakes: boolean[][] = [];
  let misses = 0;
  for (let r = 0; r < CLEAN_ROWS; r++) {
    real.push([]);
    noisy.push([]);
    guess.push([]);
    mistakes.push([]);
    for (let c = 0; c < CLEAN_COLS; c++) {
      const re = realCell(r, c);
      const nz = rngOf(seed * 7919 + r * 97 + c * 13)();
      const no = (1 - noise) * re + noise * nz;
      const g = q * re + (1 - q) * (0.6 * no + 0.15);
      const miss = Math.abs(g - re) > MISTAKE_THRESHOLD;
      if (miss) misses++;
      real[r].push(re);
      noisy[r].push(no);
      guess[r].push(g);
      mistakes[r].push(miss);
    }
  }
  return { real, noisy, guess, mistakes, misses, match: 1 - misses / (CLEAN_ROWS * CLEAN_COLS) };
}

/** One practice try: each try closes 10% of the remaining gap. */
export function practiseCleanup(skill: number, times = 1): number {
  return 1 - (1 - skill) * 0.9 ** times;
}

// ---------------------------------------------------------------------------
// Learning lane: practising compression (autoencoder)
// ---------------------------------------------------------------------------

export const COMPRESS_POINTS = 240;

/** Barks are new to it: only 30% of its practice helps. */
export function effectiveSkill(skill: number, bark: boolean): number {
  return bark ? skill * 0.3 : skill;
}

export function originalWave(x: number, bark: boolean): number {
  if (bark) {
    return (Math.exp(-((x - 0.3) ** 2) / 0.004) * Math.sin(x * 190) + 0.8 * Math.exp(-((x - 0.62) ** 2) / 0.003) * Math.sin(x * 230)) * 0.9;
  }
  return 0.55 * Math.sin(2 * Math.PI * x * 3) + 0.25 * Math.sin(2 * Math.PI * x * 11) + 0.12 * Math.sin(2 * Math.PI * x * 23);
}

export interface CompressFrame {
  original: number[];
  copy: number[];
  match: number;
}

export function compressFrame(skill: number, bark: boolean): CompressFrame {
  const n = COMPRESS_POINTS;
  const s = effectiveSkill(skill, bark);
  const original = Array.from({ length: n }, (_, i) => originalWave(i / (n - 1), bark));
  const win = Math.round(24 * (1 - s)) + 1;
  const r = rngOf(9);
  const copy = original.map((_, i) => {
    let a = 0;
    let k = 0;
    for (let j = i - win; j <= i + win; j++) {
      if (j >= 0 && j < n) {
        a += original[j];
        k++;
      }
    }
    return (a / k) * (0.4 + 0.6 * s) + (r() - 0.5) * 0.5 * (1 - s);
  });
  const err = original.reduce((a, v, i) => a + Math.abs(v - copy[i]), 0) / n;
  return { original, copy, match: Math.max(0, 1 - err / 0.4) };
}

/** Each try closes 12% of the remaining gap (capped just below perfect). */
export function practiseCompress(skill: number, times = 1): number {
  return Math.min(0.995, 1 - (1 - skill) * 0.88 ** times);
}
