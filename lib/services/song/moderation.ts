/**
 * Moderation for song text (PRD 0005 §5.2). Children are the users, so:
 *  1. local blocklist + personal-info patterns (always on, no network)
 *  2. OpenAI moderation endpoint (free; same key as lyrics) when a key is set
 * If the moderation API errors, we FAIL CLOSED in production.
 *
 * Server-only: never import from client components.
 */

import { BLOCKED_TERMS, PERSONAL_INFO_PATTERNS } from '@/lib/data/moderation-blocklist';

export interface ModerationResult {
  allowed: boolean;
  /** Internal reason for logs; never shown to the child verbatim. */
  reason?: 'blocklist' | 'personal-info' | 'flagged' | 'moderation-unavailable';
}

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

export function foldText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkBlocklist(text: string): ModerationResult {
  for (const p of PERSONAL_INFO_PATTERNS) {
    if (p.test(text)) return { allowed: false, reason: 'personal-info' };
  }
  const folded = ` ${foldText(text)} `;
  for (const term of BLOCKED_TERMS) {
    if (folded.includes(` ${term} `)) return { allowed: false, reason: 'blocklist' };
  }
  return { allowed: true };
}

function moderationKey(): string | undefined {
  return process.env.LYRICS_LLM_API_KEY || process.env.OPENAI_API_KEY || undefined;
}

async function checkOpenAIModeration(texts: string[], apiKey: string): Promise<ModerationResult> {
  const res = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'omni-moderation-latest', input: texts }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`moderation HTTP ${res.status}`);
  const data = (await res.json()) as { results?: { flagged: boolean }[] };
  const flagged = (data.results ?? []).some((r) => r.flagged);
  return flagged ? { allowed: false, reason: 'flagged' } : { allowed: true };
}

/** Moderate one or more pieces of text. All must pass. */
export async function moderate(...texts: string[]): Promise<ModerationResult> {
  const nonEmpty = texts.map((t) => t.trim()).filter(Boolean);
  for (const t of nonEmpty) {
    const local = checkBlocklist(t);
    if (!local.allowed) return local;
  }
  const key = moderationKey();
  if (!key) {
    // No key: blocklist only. Acceptable in development; refuse in production.
    if (process.env.NODE_ENV === 'production') return { allowed: false, reason: 'moderation-unavailable' };
    return { allowed: true };
  }
  try {
    return await checkOpenAIModeration(nonEmpty, key);
  } catch (error) {
    console.error('Song moderation failed:', error instanceof Error ? error.message : 'unknown');
    return { allowed: false, reason: 'moderation-unavailable' };
  }
}
