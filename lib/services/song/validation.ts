/**
 * Request validation for the song API routes (PRD 0005 §5.2).
 * Pure functions so they're unit-testable without spinning up a route.
 */

export const SONG_LIMITS = {
  promptMax: 200,
  lyricsMax: 1200,
  styleMax: 120,
} as const;

export type ValidationOk<T> = { ok: true; value: T };
export type ValidationErr = { ok: false; error: string };
export type Validation<T> = ValidationOk<T> | ValidationErr;

/** Strip control characters (keep newlines/tabs) and normalise whitespace runs. */
export function cleanText(input: string): string {
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function validateLyricsRequest(body: unknown): Validation<{ prompt: string }> {
  if (!isPlainObject(body)) return { ok: false, error: 'Body must be a JSON object' };
  const { prompt } = body;
  if (typeof prompt !== 'string') return { ok: false, error: 'prompt must be a string' };
  const clean = cleanText(prompt);
  if (!clean) return { ok: false, error: 'prompt is required' };
  if (clean.length > SONG_LIMITS.promptMax) {
    return { ok: false, error: `prompt must be at most ${SONG_LIMITS.promptMax} characters` };
  }
  return { ok: true, value: { prompt: clean } };
}

export function validateGenerateRequest(body: unknown): Validation<{ lyrics: string; style: string }> {
  if (!isPlainObject(body)) return { ok: false, error: 'Body must be a JSON object' };
  const { lyrics, style } = body;
  if (typeof lyrics !== 'string') return { ok: false, error: 'lyrics must be a string' };
  if (style !== undefined && typeof style !== 'string') return { ok: false, error: 'style must be a string' };
  const cleanLyrics = cleanText(lyrics);
  const cleanStyle = cleanText(style ?? '').replace(/\n/g, ' ');
  if (!cleanLyrics) return { ok: false, error: 'lyrics are required' };
  if (cleanLyrics.length > SONG_LIMITS.lyricsMax) {
    return { ok: false, error: `lyrics must be at most ${SONG_LIMITS.lyricsMax} characters` };
  }
  if (cleanStyle.length > SONG_LIMITS.styleMax) {
    return { ok: false, error: `style must be at most ${SONG_LIMITS.styleMax} characters` };
  }
  return { ok: true, value: { lyrics: cleanLyrics, style: cleanStyle } };
}

/** Default style when the family didn't give one, and the kid-safe suffix we always add. */
export const DEFAULT_STYLE = 'cheerful, catchy pop song';
export const KID_SAFE_STYLE_SUFFIX = 'family-friendly song for children, clear friendly vocals';

export function buildStylePrompt(style: string): string {
  const base = style.trim() || DEFAULT_STYLE;
  return `${base}, ${KID_SAFE_STYLE_SUFFIX}`;
}
