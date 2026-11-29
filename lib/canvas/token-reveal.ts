/**
 * Split a generated page into the chunks the model actually produced, so the
 * card can "type" it out token by token like a live LLM. The page is fully
 * written and moderated on the server first; nothing unmoderated is shown.
 *
 * The model's tokens (from logprobs) include the reply's format labels
 * ("TITLE: …", "PAGE:"), so we find where the page text starts inside the
 * joined tokens and keep only the tokens that cover it. If the tokens don't
 * line up (no logprobs, mock provider, cleaned-up text), fall back to words.
 *
 * Always returns chunks that join back to exactly `text`.
 */

import type { TokenLogprob } from '@/types/canvas';

/** Words plus their trailing whitespace: "Once ", "upon ", "a ", "time." */
export function splitIntoWords(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [];
}

export function splitIntoTokens(text: string, logprobs?: TokenLogprob[] | null): string[] {
  if (!text) return [];
  if (!logprobs?.length) return splitIntoWords(text);

  const joined = logprobs.map((t) => t.token).join('');
  const start = joined.lastIndexOf(text);
  if (start < 0) return splitIntoWords(text);
  const end = start + text.length;

  const chunks: string[] = [];
  let offset = 0;
  for (const { token } of logprobs) {
    const tokStart = offset;
    const tokEnd = offset + token.length;
    offset = tokEnd;
    if (tokEnd <= start || tokStart >= end) continue;
    // Trim the token where it straddles the page's start or end.
    chunks.push(token.slice(Math.max(0, start - tokStart), Math.min(token.length, end - tokStart)));
  }
  return chunks.join('') === text ? chunks : splitIntoWords(text);
}
