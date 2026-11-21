/**
 * POST /api/song/lyrics — stage 1 of song generation (PRD 0005 §5.2).
 * prompt → moderated → LLM writes kid-appropriate tagged lyrics (+ logprobs)
 * → generated lyrics moderated → returned. Keys stay on the server.
 */

import { NextRequest, NextResponse } from 'next/server';
import { lyricsRateLimiter } from '@/lib/utils/rate-limiter';
import { guardSongRequest, readJson, songError } from '@/lib/services/song/route-guard';
import { validateLyricsRequest } from '@/lib/services/song/validation';
import { moderate } from '@/lib/services/song/moderation';
import { getLyricsProvider } from '@/lib/services/lyrics';

export async function POST(request: NextRequest) {
  const blocked = guardSongRequest(request, lyricsRateLimiter, 'Song lyrics API');
  if (blocked) return blocked;

  const parsed = validateLyricsRequest(await readJson(request));
  if (!parsed.ok) return songError(400, 'invalid', parsed.error);
  const { prompt } = parsed.value;

  try {
    const input = await moderate(prompt);
    if (!input.allowed) {
      console.warn('Song lyrics API: prompt blocked', input.reason);
      return input.reason === 'moderation-unavailable'
        ? songError(503, 'provider', 'Moderation unavailable')
        : songError(422, 'moderation', 'Prompt not allowed');
    }

    const provider = getLyricsProvider();
    const result = await provider.generate(prompt);

    const output = await moderate(result.title, result.style, result.lyrics);
    if (!output.allowed) {
      console.warn('Song lyrics API: generated lyrics blocked', output.reason);
      return output.reason === 'moderation-unavailable'
        ? songError(503, 'provider', 'Moderation unavailable')
        : songError(422, 'moderation', 'Generated lyrics not allowed');
    }

    console.log('Song lyrics API: generated lyrics via', result.provider);
    return NextResponse.json({
      title: result.title,
      lyrics: result.lyrics,
      stylePrompt: result.style,
      logprobs: result.logprobs,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    console.error('Song lyrics API: failed:', error instanceof Error ? error.message : 'unknown');
    return songError(502, 'provider', 'Could not write lyrics');
  }
}
