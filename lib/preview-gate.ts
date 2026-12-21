/**
 * Preview gate: keeps the unlaunched product (canvas, Song Lab, lessons, their
 * paid APIs) behind a passcode until real login exists. Used by middleware.ts.
 *
 * - Set PREVIEW_PASSCODE on the host (a long random string).
 * - Open any gated page once with ?preview=<passcode>; a cookie keeps you in
 *   for 30 days. ?preview=off signs you out.
 * - Changing PREVIEW_PASSCODE signs everyone out.
 * - 5 wrong guesses from one IP lock that IP out for 15 minutes (even the right
 *   passcode is refused meanwhile), so a short passcode can't be brute-forced
 *   in minutes.
 * - Not set: open in development, closed in production (fails safe).
 *
 * When login lands, replace the cookie check in middleware.ts with "is signed in".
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

/** Wrong passcode guesses allowed per IP per window before lockout. */
export const MAX_WRONG_GUESSES = 5;
export const WRONG_GUESS_WINDOW_MS = 15 * 60 * 1000;

interface GuessEntry {
  count: number;
  windowStart: number;
}

/**
 * Counts wrong passcode guesses per IP. In memory and per server instance (no
 * timers, so it runs in the middleware's edge runtime): it slows a guesser on
 * one IP to 5 tries per 15 minutes, but someone using many IPs can still go
 * faster. A long passcode is the real protection.
 */
export class WrongGuessLimiter {
  private entries = new Map<string, GuessEntry>();

  constructor(
    private max = MAX_WRONG_GUESSES,
    private windowMs = WRONG_GUESS_WINDOW_MS,
  ) {}

  private live(ip: string, now: number): GuessEntry | undefined {
    const e = this.entries.get(ip);
    if (e && now - e.windowStart >= this.windowMs) {
      this.entries.delete(ip);
      return undefined;
    }
    return e;
  }

  /** Seconds until this IP may guess again, or 0 if it isn't locked out. */
  lockedFor(ip: string, now = Date.now()): number {
    const e = this.live(ip, now);
    if (!e || e.count < this.max) return 0;
    return Math.ceil((e.windowStart + this.windowMs - now) / 1000);
  }

  recordWrong(ip: string, now = Date.now()) {
    const e = this.live(ip, now);
    if (e) e.count++;
    else this.entries.set(ip, { count: 1, windowStart: now });
    // Keep memory bounded: drop expired entries once the map gets large.
    if (this.entries.size > 10_000) {
      for (const [key, entry] of this.entries) {
        if (now - entry.windowStart >= this.windowMs) this.entries.delete(key);
      }
    }
  }

  reset() {
    this.entries.clear();
  }
}

export const wrongGuessLimiter = new WrongGuessLimiter();

/** Client IP from proxy headers (Vercel and most hosts set x-forwarded-for). */
export function clientIp(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    headers.get('x-real-ip') ||
    headers.get('cf-connecting-ip') ||
    'unknown'
  );
}
