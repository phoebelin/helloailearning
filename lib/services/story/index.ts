/**
 * Story writing, one picture-book page per call. The model only ever sees the
 * idea and the pages so far (including any the family edited), so each page is
 * generated on the spot and the story can change direction.
 *
 * Uses the same OpenAI key/model as lyrics (LYRICS_LLM_API_KEY, LYRICS_LLM_MODEL),
 * with per-token logprobs kept for a future "next-word guesses" layer.
 *
 * Server-only.
 */

import type { StoryProviderId, TokenLogprob } from '@/types/canvas';

export interface StoryPageRequest {
  /** The family's story idea. */
  prompt: string;
  /** Text of every page so far, in order. Empty for the first page. */
  pages: string[];
  /** True when this page should wrap the story up. */
  isLastPage: boolean;
}

export interface StoryPageResult {
  /** Only set for the first page. */
  title?: string;
  text: string;
  logprobs: TokenLogprob[] | null;
  provider: StoryProviderId;
  model: string;
}

export interface StoryProvider {
  id: StoryProviderId;
  writePage(req: StoryPageRequest): Promise<StoryPageResult>;
}

export const STORY_SYSTEM_PROMPT = `You write a children's picture book for ages 4-9, ONE PAGE AT A TIME.
Voice and style:
- Warm, playful read-aloud voice, like a classic picture book.
- Short, simple sentences. Vivid, concrete pictures a child can imagine.
- A little rhythm or repetition is welcome. Gentle humor. Kind characters.
- Kind, safe and age-appropriate: no violence, romance, brand names, real people, or scary themes.
Each page:
- 2 to 4 sentences, at most 60 words. It is a single page, not the whole story.
- Continue naturally from the pages so far. Never repeat or summarize earlier pages.
- Do not end the story unless you are told this is the last page. Leave the reader wanting to turn the page.
Reply in EXACTLY this format and nothing else:
TITLE: <short story title> (only when writing page 1)
PAGE:
<the page text>`;

/** Build the user message: the idea plus every page so far. Exported for tests. */
export function buildStoryUserMessage({ prompt, pages, isLastPage }: StoryPageRequest): string {
  const n = pages.length + 1;
  const sofar = pages.length
    ? `Pages so far:\n${pages.map((p, i) => `Page ${i + 1}: ${p}`).join('\n')}\n\n`
    : '';
  const ask =
    n === 1
      ? 'Write page 1, with a TITLE.'
      : isLastPage
        ? `Write page ${n}. This is the LAST page: give the story a happy, satisfying ending. No TITLE.`
        : `Write page ${n}. No TITLE.`;
  return `Story idea: ${prompt}\n\n${sofar}${ask}`;
}

/** Parse the TITLE/PAGE format. Exported for tests. */
export function parseStoryOutput(text: string, wantTitle: boolean): { title?: string; text: string } | null {
  const title = /TITLE:\s*(.+)/i.exec(text)?.[1]?.trim();
  const pageIdx = text.search(/PAGE:\s*/i);
  // Tolerate a model that skips the PAGE: label on later pages.
  const body = (pageIdx >= 0 ? text.slice(pageIdx).replace(/^PAGE:\s*/i, '') : text.replace(/TITLE:.*\n?/i, ''))
    .trim()
    // Strip quotes only when they wrap the whole page; a page can end in dialogue.
    .replace(/^"([^"]*)"$/, '$1');
  if (!body) return null;
  if (wantTitle && !title) return null;
  return {
    title: wantTitle && title ? title.replace(/^["']|["']$/g, '').slice(0, 80) : undefined,
    text: body.slice(0, 600),
  };
}

// ---------------------------------------------------------------------------
// OpenAI
// ---------------------------------------------------------------------------

interface OpenAIChatResponse {
  model: string;
  choices: {
    message: { content: string | null };
    logprobs?: {
      content?: { token: string; logprob: number; top_logprobs?: { token: string; logprob: number }[] }[] | null;
    } | null;
  }[];
}

export function createOpenAIStoryProvider(apiKey: string, model: string): StoryProvider {
  return {
    id: 'openai',
    async writePage(req) {
      const wantTitle = req.pages.length === 0;
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: STORY_SYSTEM_PROMPT },
            { role: 'user', content: buildStoryUserMessage(req) },
          ],
          max_tokens: 200,
          temperature: 0.9,
          logprobs: true,
          top_logprobs: 5,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) {
        // Log only OpenAI's error code, never the body, which may echo the story.
        const code = await res
          .json()
          .then((b: { error?: { code?: string; type?: string } }) => b.error?.code || b.error?.type)
          .catch(() => undefined);
        throw new Error(`story HTTP ${res.status}${code ? ` (${code})` : ''}`);
      }
      const data = (await res.json()) as OpenAIChatResponse;
      const choice = data.choices?.[0];
      const parsed = parseStoryOutput(choice?.message?.content ?? '', wantTitle);
      if (!parsed) throw new Error('story: unparseable model output');
      const logprobs: TokenLogprob[] | null =
        choice?.logprobs?.content?.map((t) => ({
          token: t.token,
          logprob: t.logprob,
          top: (t.top_logprobs ?? []).map((a) => ({ token: a.token, logprob: a.logprob })),
        })) ?? null;
      return { ...parsed, logprobs, provider: 'openai', model: data.model || model };
    },
  };
}

// ---------------------------------------------------------------------------
// Mock (development without keys)
// ---------------------------------------------------------------------------

const MOCK_PAGES = [
  (t: string) => `Once upon a time, there was ${t}. Every morning, the sun peeked in to say hello.`,
  () => 'One day, something surprising happened. A tiny note floated down from the sky!',
  () => '“What could it say?” everyone wondered. They opened it slowly, slowly, slowly…',
  () => 'It was an invitation to the biggest, brightest party in the whole wide world.',
];

export const mockStoryProvider: StoryProvider = {
  id: 'mock',
  async writePage({ prompt, pages, isLastPage }) {
    await new Promise((r) => setTimeout(r, 1500));
    const topic = prompt.replace(/^(a|an|the)\s+/i, '').slice(0, 60) || 'a curious little friend';
    const text = isLastPage
      ? 'And everyone danced until the stars came out. The End.'
      : MOCK_PAGES[pages.length % MOCK_PAGES.length](`a ${topic}`);
    return {
      title: pages.length === 0 ? `The Story of ${topic.replace(/\b\w/g, (c) => c.toUpperCase())}` : undefined,
      text,
      logprobs: null,
      provider: 'mock',
      model: 'mock',
    };
  },
};

/** Pick the provider from env. Mock is only allowed outside production. */
export function getStoryProvider(): StoryProvider {
  const key = process.env.LYRICS_LLM_API_KEY || process.env.OPENAI_API_KEY;
  if (key) return createOpenAIStoryProvider(key, process.env.LYRICS_LLM_MODEL || 'gpt-4o-mini');
  if (process.env.NODE_ENV === 'production') throw new Error('LYRICS_LLM_API_KEY is not configured');
  return mockStoryProvider;
}
