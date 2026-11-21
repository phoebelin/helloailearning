/**
 * POST /api/song/generate — stage 2 of song generation (PRD 0005 §5.2).
 * lyrics + style → moderated (always, even for LLM lyrics: the client is
 * untrusted) → music provider → audio returned as base64.
 */

import { NextRequest, NextResponse } from 'next/server';
import { songRateLimiter } from '@/lib/utils/rate-limiter';
import { guardSongRequest, readJson, songError } from '@/lib/services/song/route-guard';
import { buildStylePrompt, validateGenerateRequest } from '@/lib/services/song/validation';
import { moderate } from '@/lib/services/song/moderation';
import { getMusicProvider, getSongSeconds, MusicConfigError } from '@/lib/services/music';

// Music generation takes tens of seconds.
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const blocked = guardSongRequest(request, songRateLimiter, 'Song generate API');
  if (blocked) return blocked;

  const parsed = validateGenerateRequest(await readJson(request));
  if (!parsed.ok) return songError(400, 'invalid', parsed.error);
  const { lyrics, style } = parsed.value;

  try {
    const check = await moderate(lyrics, style);
    if (!check.allowed) {
      console.warn('Song generate API: input blocked', check.reason);
      return check.reason === 'moderation-unavailable'
        ? songError(503, 'provider', 'Moderation unavailable')
        : songError(422, 'moderation', 'Lyrics not allowed');
    }

    const stylePrompt = buildStylePrompt(style);
    const provider = getMusicProvider();
    const result = await provider.generate({ lyrics, stylePrompt, durationSec: getSongSeconds() });

    console.log('Song generate API: generated audio via', result.provider, `${result.audio.byteLength} bytes`);
    return NextResponse.json({
      audioBase64: Buffer.from(result.audio).toString('base64'),
      mimeType: result.mimeType,
      provider: result.provider,
      providerParams: result.providerParams,
      stylePrompt,
      musicPromptSent: result.musicPromptSent,
      durationSec: result.durationSec,
    });
  } catch (error) {
    if (error instanceof MusicConfigError) {
      console.error('Song generate API: misconfigured:', error.message);
      return songError(503, 'provider', 'Music generation is not configured');
    }
    console.error('Song generate API: failed:', error instanceof Error ? error.message : 'unknown');
    return songError(502, 'provider', 'Could not make the song');
  }
}
