/**
 * Preview gate: keeps the unlaunched product (canvas, Song Lab, lessons, their
 * paid APIs) behind a passcode until real login exists. Used by middleware.ts.
 *
 * - Set PREVIEW_PASSCODE on the host (a long random string).
 * - Open any gated page once with ?preview=<passcode>; a cookie keeps you in
 *   for 30 days. ?preview=off signs you out.
 * - Changing PREVIEW_PASSCODE signs everyone out.
 * - Not set: open in development, closed in production (fails safe).
 *
 * When login lands, swap hasAccess() for "is signed in".
 */

export const PREVIEW_COOKIE = 'preview_access';
export const PREVIEW_PARAM = 'preview';
export const PREVIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Pages that need the passcode. Everything else (/, /privacy, /login) is public. */
export const GATED_PAGE_PREFIXES = [
  '/canvas',
  '/song-lab',
  '/courses',
  '/projects',
  '/lessons',
  // Leftover developer test pages.
  '/bert-demo',
  '/sentiment-test',
  '/test-activity-steps',
  '/test-speech',
  '/test-tts',
] as const;

/** APIs only the gated pages call (and that cost money per request). */
export const GATED_API_PREFIXES = ['/api/song', '/api/story', '/api/tts'] as const;

function matches(pathname: string, prefixes: readonly string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function gateKind(pathname: string): 'page' | 'api' | null {
  if (matches(pathname, GATED_API_PREFIXES)) return 'api';
  if (matches(pathname, GATED_PAGE_PREFIXES)) return 'page';
  return null;
}

/**
 * The cookie holds a hash of the passcode, never the passcode itself, so a
 * copied cookie doesn't reveal it and a new passcode invalidates old cookies.
 */
export async function passcodeToken(passcode: string): Promise<string> {
  const data = new TextEncoder().encode(`ailfk-preview:${passcode}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time comparison for equal-length hex tokens. */
export function tokensEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type GateConfig =
  | { mode: 'open' } // development with no passcode set
  | { mode: 'closed' } // production with no passcode set
  | { mode: 'passcode'; passcode: string };

export function gateConfig(env: { PREVIEW_PASSCODE?: string; NODE_ENV?: string }): GateConfig {
  const passcode = env.PREVIEW_PASSCODE?.trim();
  if (passcode) return { mode: 'passcode', passcode };
  return env.NODE_ENV === 'production' ? { mode: 'closed' } : { mode: 'open' };
}
