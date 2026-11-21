import type { MusicProviderId } from '@/types/canvas';

/**
 * Song length. Music providers bill per second of audio (ACE-Step on fal is
 * ~$0.0002/s), so short songs keep cost down: 20s ≈ $0.004, 60s ≈ $0.012.
 * Override with SONG_DURATION_SEC (clamped to 10–60).
 */
export const DEFAULT_SONG_SECONDS = 20;
export const MIN_SONG_SECONDS = 10;
export const MAX_SONG_SECONDS = 60;

export function getSongSeconds(): number {
  const raw = Number(process.env.SONG_DURATION_SEC);
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_SONG_SECONDS;
  return Math.min(MAX_SONG_SECONDS, Math.max(MIN_SONG_SECONDS, Math.round(raw)));
}

export interface MusicRequest {
  lyrics: string;
  /** Final style prompt (already includes the kid-safe suffix). */
  stylePrompt: string;
  durationSec: number;
}

export interface MusicResult {
  audio: Uint8Array;
  mimeType: string;
  provider: MusicProviderId;
  /** Everything needed to reproduce the call (seed, steps, model id…). */
  providerParams: Record<string, string | number | boolean | null>;
  /** The exact request the provider received, for the open-it-up "Recipe" layer. */
  musicPromptSent: string;
  durationSec?: number;
}

export interface MusicProvider {
  id: MusicProviderId;
  generate(req: MusicRequest): Promise<MusicResult>;
}

export class MusicProviderError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
  }
}
