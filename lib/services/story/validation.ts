/**
 * Request validation for /api/story/page. The client is untrusted: pages may
 * have been edited by the family, so they're length-checked and moderated too.
 */

import { cleanText, type Validation } from '@/lib/services/song/validation';

export const STORY_LIMITS = {
  promptMax: 200,
  pageMax: 600,
  /** The AI wraps the story up on this page and won't write past it. */
  maxPages: 10,
} as const;

export interface StoryPageInput {
  prompt: string;
  pages: string[];
}

export function validateStoryPageRequest(body: unknown): Validation<StoryPageInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Body must be a JSON object' };
  }
  const { prompt, pages } = body as Record<string, unknown>;
  if (typeof prompt !== 'string') return { ok: false, error: 'prompt must be a string' };
  const cleanPrompt = cleanText(prompt);
  if (!cleanPrompt) return { ok: false, error: 'prompt is required' };
  if (cleanPrompt.length > STORY_LIMITS.promptMax) {
    return { ok: false, error: `prompt must be at most ${STORY_LIMITS.promptMax} characters` };
  }

  const rawPages = pages ?? [];
  if (!Array.isArray(rawPages) || !rawPages.every((p) => typeof p === 'string')) {
    return { ok: false, error: 'pages must be an array of strings' };
  }
  if (rawPages.length >= STORY_LIMITS.maxPages) {
    return { ok: false, error: `stories have at most ${STORY_LIMITS.maxPages} pages` };
  }
  const cleanPages = rawPages.map((p) => cleanText(p));
  if (cleanPages.some((p) => !p)) return { ok: false, error: 'pages cannot be empty' };
  if (cleanPages.some((p) => p.length > STORY_LIMITS.pageMax)) {
    return { ok: false, error: `each page must be at most ${STORY_LIMITS.pageMax} characters` };
  }
  return { ok: true, value: { prompt: cleanPrompt, pages: cleanPages } };
}
