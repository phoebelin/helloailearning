/**
 * POST /api/story/page — writes ONE picture-book page.
 * { prompt, pages: [text of pages so far] } → moderated (the idea and every
 * page, since pages may be user-edited) → LLM writes the next page → moderated
 * → returned. The full story is never generated at once. Keys stay on the server.
 */

import { NextRequest, NextResponse } from 'next/server';
import { storyRateLimiter } from '@/lib/utils/rate-limiter';
import { guardSongRequest, readJson, songError } from '@/lib/services/song/route-guard';
import { moderate } from '@/lib/services/song/moderation';
import { STORY_LIMITS, validateStoryPageRequest } from '@/lib/services/story/validation';
import { getStoryProvider } from '@/lib/services/story';

export async function POST(request: NextRequest) {
  const blocked = guardSongRequest(request, storyRateLimiter, 'Story page API');
  if (blocked) return blocked;

  const parsed = validateStoryPageRequest(await readJson(request));
  if (!parsed.ok) return songError(400, 'invalid', parsed.error);
  const { prompt, pages } = parsed.value;

  try {
    const input = await moderate(prompt, ...pages);
    if (!input.allowed) {
      console.warn('Story page API: input blocked', input.reason);
      return input.reason === 'moderation-unavailable'
        ? songError(503, 'provider', 'Moderation unavailable')
        : songError(422, 'moderation', 'Story not allowed');
    }

    const isLastPage = pages.length + 1 >= STORY_LIMITS.maxPages;
    const result = await getStoryProvider().writePage({ prompt, pages, isLastPage });

    const output = await moderate(result.title ?? '', result.text);
    if (!output.allowed) {
      console.warn('Story page API: generated page blocked', output.reason);
      return output.reason === 'moderation-unavailable'
        ? songError(503, 'provider', 'Moderation unavailable')
        : songError(422, 'moderation', 'Generated page not allowed');
    }

    console.log('Story page API: wrote page', pages.length + 1, 'via', result.provider);
    return NextResponse.json({
      title: result.title,
      text: result.text,
      isLastPage,
      logprobs: result.logprobs,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    console.error('Story page API: failed:', error instanceof Error ? error.message : 'unknown');
    return songError(502, 'provider', 'Could not write the page');
  }
}
