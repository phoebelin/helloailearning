import { NextResponse, type NextRequest } from 'next/server';
import {
  PREVIEW_COOKIE,
  PREVIEW_COOKIE_MAX_AGE,
  PREVIEW_PARAM,
  clientIp,
  gateConfig,
  gateKind,
  passcodeToken,
  tokensEqual,
  wrongGuessLimiter,
} from '@/lib/preview-gate';

/** Preview gate in front of the unlaunched product. See lib/preview-gate.ts. */
export async function middleware(request: NextRequest) {
  const kind = gateKind(request.nextUrl.pathname);
  if (!kind) return NextResponse.next();

  const config = gateConfig(process.env);
  if (config.mode === 'open') return NextResponse.next();

  const expected = config.mode === 'passcode' ? await passcodeToken(config.passcode) : null;
  const url = request.nextUrl;
  const given = url.searchParams.get(PREVIEW_PARAM);

  // ?preview=<passcode> unlocks; ?preview=off signs out. Either way, drop the
  // param from the address bar so the passcode isn't left in history or shared links.
  if (given !== null && kind === 'page') {
    const clean = url.clone();
    clean.searchParams.delete(PREVIEW_PARAM);
    if (given === 'off') {
      const res = NextResponse.redirect(new URL('/', url));
      res.cookies.delete(PREVIEW_COOKIE);
      return res;
    }
    if (expected) {
      const ip = clientIp(request.headers);
      const wait = wrongGuessLimiter.lockedFor(ip);
      if (wait > 0) {
        return new NextResponse('Too many wrong passcodes. Try again in 15 minutes.', {
          status: 429,
          headers: { 'Retry-After': String(wait), 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
      if (!tokensEqual(await passcodeToken(given), expected)) {
        wrongGuessLimiter.recordWrong(ip);
        return NextResponse.redirect(new URL('/', url));
      }
      const res = NextResponse.redirect(clean);
      res.cookies.set(PREVIEW_COOKIE, expected, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: PREVIEW_COOKIE_MAX_AGE,
      });
      return res;
    }
  }

  const cookie = request.cookies.get(PREVIEW_COOKIE)?.value;
  if (expected && cookie && tokensEqual(cookie, expected)) return NextResponse.next();

  if (kind === 'api') {
    return NextResponse.json({ error: 'Not available yet' }, { status: 401 });
  }
  // Public visitors land on the landing page, not an error.
  return NextResponse.redirect(new URL('/', url));
}

export const config = {
  matcher: [
    '/canvas/:path*',
    '/song-lab/:path*',
    '/courses/:path*',
    '/projects/:path*',
    '/lessons/:path*',
    '/bert-demo/:path*',
    '/sentiment-test/:path*',
    '/test-activity-steps/:path*',
    '/test-speech/:path*',
    '/test-tts/:path*',
    '/api/song/:path*',
    '/api/story/:path*',
    '/api/tts/:path*',
  ],
};
