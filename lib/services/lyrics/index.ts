/**
 * Lyrics generation behind a swappable provider (PRD 0005 §5.3).
 *
 * Provider choice: the future "next-word guesses" layer needs per-token
 * probabilities. Claude's Messages API does not return logprobs; OpenAI's Chat
 * Completions does (`logprobs` + `top_logprobs`), so OpenAI is the default.
 * Logprobs are stored with every song even though v1 doesn't show them.
 *
 * Server-only.
 */

import type { LyricsProviderId, TokenLogprob } from '@/types/canvas';
import { getSongSeconds } from '@/lib/services/music/types';

export interface LyricsResult {
  title: string;
  lyrics: string;
  /** Short musical style description the LLM suggests (fed to the music API). */
  style: string;
  logprobs: TokenLogprob[] | null;
  provider: LyricsProviderId;
  model: string;
}

export interface LyricsProvider {
  id: LyricsProviderId;
  generate(prompt: string): Promise<LyricsResult>;
}

/** Song shape that fits the music length, so lyrics aren't cut off or stretched. */
function songShape(seconds: number): string {
  if (seconds <= 25) return `About ${seconds} seconds of singing: one [verse], then one [chorus].\n- Each section exactly 2 short lines.`;
  if (seconds <= 40) return `About ${seconds} seconds of singing: one [verse], one [chorus], then the [chorus] again.\n- Each section 2-3 short lines.`;
  return `About ${seconds} seconds of singing: one [verse], one [chorus], a second [verse], then the [chorus] again.\n- Each section 2-4 short lines.`;
}

export function buildLyricsSystemPrompt(seconds: number = getSongSeconds()): string {
  return `You write short, joyful song lyrics for children aged 5-12 and their families.
Rules:
- Kind, safe and age-appropriate. No violence, romance, brand names, real people, or scary themes.
- ${songShape(seconds)}
- Simple words, strong rhymes, easy to sing along.
- Tag every section on its own line exactly like [verse] or [chorus].
Reply in EXACTLY this format and nothing else:
TITLE: <a short song title>
STYLE: <genre, mood and 1-2 instruments in under 12 words>
LYRICS:
<the lyrics>`;
}

/** Parse the TITLE/STYLE/LYRICS format. Exported for tests. */
export function parseLyricsOutput(text: string): { title: string; style: string; lyrics: string } | null {
  const title = /TITLE:\s*(.+)/i.exec(text)?.[1]?.trim();
  const style = /STYLE:\s*(.+)/i.exec(text)?.[1]?.trim() ?? '';
  const lyricsIdx = text.search(/LYRICS:\s*/i);
  if (!title || lyricsIdx < 0) return null;
  const lyrics = text.slice(lyricsIdx).replace(/^LYRICS:\s*/i, '').trim();
  if (!lyrics) return null;
  return { title: title.replace(/^["']|["']$/g, '').slice(0, 80), style: style.slice(0, 120), lyrics };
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

export function createOpenAILyricsProvider(apiKey: string, model: string): LyricsProvider {
  return {
    id: 'openai',
    async generate(prompt) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: buildLyricsSystemPrompt() },
            { role: 'user', content: `Write a song about: ${prompt}` },
          ],
          max_tokens: 500,
          temperature: 0.9,
          logprobs: true,
          top_logprobs: 5,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) {
        // Log only OpenAI's error code (e.g. insufficient_quota), never the body, which may echo the prompt.
        const code = await res
          .json()
          .then((b: { error?: { code?: string; type?: string } }) => b.error?.code || b.error?.type)
          .catch(() => undefined);
        throw new Error(`lyrics HTTP ${res.status}${code ? ` (${code})` : ''}`);
      }
      const data = (await res.json()) as OpenAIChatResponse;
      const choice = data.choices?.[0];
      const parsed = parseLyricsOutput(choice?.message?.content ?? '');
      if (!parsed) throw new Error('lyrics: unparseable model output');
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

export const mockLyricsProvider: LyricsProvider = {
  id: 'mock',
  async generate(prompt) {
    await new Promise((r) => setTimeout(r, 2500));
    const topic = prompt.replace(/^(a|an|the)\s+/i, '').replace(/^.*?\babout\s+/i, '').slice(0, 40) || 'today';
    return {
      title: `The ${topic.replace(/\b\w/g, (c) => c.toUpperCase())} Song`,
      style: 'bouncy kids pop with ukulele',
      lyrics: [
        '[verse]',
        `Woke up this morning thinking of ${topic}`,
        'Sun in the sky and a song in my head',
        '',
        '[chorus]',
        `La la la, ${topic}, here we go`,
        'Sing it high and sing it low',
        '',
        '[verse]',
        'Clap your hands and stomp your feet',
        `${topic} makes the day complete`,
        '',
        '[chorus]',
        `La la la, ${topic}, here we go`,
        'Sing it high and sing it low',
      ].join('\n'),
      logprobs: null,
      provider: 'mock',
      model: 'mock',
    };
  },
};

/** Pick the provider from env. Mock is only allowed outside production. */
export function getLyricsProvider(): LyricsProvider {
  const key = process.env.LYRICS_LLM_API_KEY || process.env.OPENAI_API_KEY;
  if (key) return createOpenAILyricsProvider(key, process.env.LYRICS_LLM_MODEL || 'gpt-4o-mini');
  if (process.env.NODE_ENV === 'production') throw new Error('LYRICS_LLM_API_KEY is not configured');
  return mockLyricsProvider;
}
