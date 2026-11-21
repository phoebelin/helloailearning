/**
 * Music generation behind a swappable provider (PRD 0005 §5.3).
 *
 *   MUSIC_PROVIDER=elevenlabs  (default when ELEVENLABS_API_KEY is set)
 *   MUSIC_PROVIDER=ace-step    (fal.ai; needs FAL_KEY)
 *   MUSIC_PROVIDER=mock        (default in development with no keys; refused in production)
 *
 * Server-only. Keys never leave the server.
 */

import type { MusicProviderId } from '@/types/canvas';
import { createElevenLabsProvider } from './elevenlabs';
import { createAceStepProvider } from './ace-step';
import { mockMusicProvider } from './mock';

export * from './types';
import type { MusicProvider } from './types';

export class MusicConfigError extends Error {}

export function getMusicProvider(): MusicProvider {
  const requested = process.env.MUSIC_PROVIDER as MusicProviderId | undefined;
  const isProd = process.env.NODE_ENV === 'production';
  const id: MusicProviderId =
    requested ?? (process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : process.env.FAL_KEY ? 'ace-step' : 'mock');

  switch (id) {
    case 'elevenlabs': {
      const key = process.env.ELEVENLABS_API_KEY;
      if (!key) throw new MusicConfigError('ELEVENLABS_API_KEY is not configured');
      return createElevenLabsProvider(key);
    }
    case 'ace-step': {
      const key = process.env.FAL_KEY;
      if (!key) throw new MusicConfigError('FAL_KEY is not configured');
      return createAceStepProvider(key, process.env.FAL_ACE_STEP_ENDPOINT || 'fal-ai/ace-step');
    }
    case 'mock':
      if (isProd) throw new MusicConfigError('Mock music provider is disabled in production');
      return mockMusicProvider;
    default:
      throw new MusicConfigError(`Unknown MUSIC_PROVIDER "${String(id)}"`);
  }
}
