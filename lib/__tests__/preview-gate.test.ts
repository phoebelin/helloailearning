/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import {
  GATED_API_PREFIXES,
  GATED_PAGE_PREFIXES,
  PREVIEW_COOKIE,
  WRONG_GUESS_WINDOW_MS,
  WrongGuessLimiter,
  clientIp,
  gateConfig,
  gateKind,
  passcodeToken,
  tokensEqual,
  wrongGuessLimiter,
} from '../preview-gate';
import { config as middlewareConfig, middleware } from '../../middleware';

const PASS = 'correct-horse-battery-staple';
/** Always the live process.env (tests replace the object in afterEach). */
const env = () => process.env as Record<string, string | undefined>;

function req(path: string, cookie?: string, ip = '203.0.113.1') {
  const headers: Record<string, string> = { 'x-forwarded-for': ip };
  if (cookie) headers.cookie = `${PREVIEW_COOKIE}=${cookie}`;
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

beforeEach(() => wrongGuessLimiter.reset());

describe('gateKind', () => {
  it.each([
    ['/canvas', 'page'],
    ['/canvas/abc', 'page'],
    ['/lessons/how-machines-learn', 'page'],
    ['/courses', 'page'],
    ['/test-tts', 'page'],
    ['/api/song/generate', 'api'],
    ['/api/story/page', 'api'],
    ['/api/tts', 'api'],
  ])('%s is gated as %s', (path, kind) => {
    expect(gateKind(path)).toBe(kind);
  });

  it.each(['/', '/privacy', '/login', '/api/waitlist', '/canvasx', '/coursesfoo'])('%s is public', (path) => {
    expect(gateKind(path)).toBeNull();
  });

  it('middleware matcher covers exactly the gated prefixes', () => {
    const fromMatcher = middlewareConfig.matcher.map((m) => m.replace('/:path*', '')).sort();
    expect(fromMatcher).toEqual([...GATED_PAGE_PREFIXES, ...GATED_API_PREFIXES].sort());
  });
});

describe('gateConfig', () => {
  it('is open in development without a passcode, closed in production', () => {
    expect(gateConfig({ NODE_ENV: 'development' })).toEqual({ mode: 'open' });
    expect(gateConfig({ NODE_ENV: 'production' })).toEqual({ mode: 'closed' });
    expect(gateConfig({ NODE_ENV: 'production', PREVIEW_PASSCODE: '  ' })).toEqual({ mode: 'closed' });
    expect(gateConfig({ NODE_ENV: 'production', PREVIEW_PASSCODE: PASS })).toEqual({ mode: 'passcode', passcode: PASS });
  });
});

describe('tokens', () => {
  it('hashes deterministically and never contains the passcode', async () => {
    const t = await passcodeToken(PASS);
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    expect(t).toBe(await passcodeToken(PASS));
    expect(t).not.toContain(PASS);
    expect(tokensEqual(t, await passcodeToken('other'))).toBe(false);
    expect(tokensEqual(t, t.slice(1))).toBe(false);
  });
});

describe('middleware', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  describe('with a passcode set', () => {
    beforeEach(() => {
      env().PREVIEW_PASSCODE = PASS;
    });

    it('redirects visitors without access to the landing page', async () => {
      const res = await middleware(req('/canvas'));
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/');
    });

    it('answers gated APIs with 401', async () => {
      const res = await middleware(req('/api/song/generate'));
      expect(res.status).toBe(401);
    });

    it('unlocks with ?preview=<passcode>, sets the cookie and strips the param', async () => {
      const res = await middleware(req(`/canvas?lesson=zhorai&preview=${PASS}`));
      expect(res.headers.get('location')).toBe('http://localhost:3000/canvas?lesson=zhorai');
      const cookie = res.cookies.get(PREVIEW_COOKIE);
      expect(cookie?.value).toBe(await passcodeToken(PASS));
      expect(cookie?.httpOnly).toBe(true);
    });

    it('rejects a wrong passcode', async () => {
      const res = await middleware(req('/canvas?preview=guess'));
      expect(res.headers.get('location')).toBe('http://localhost:3000/');
      expect(res.cookies.get(PREVIEW_COOKIE)).toBeUndefined();
    });

    it('lets a valid cookie through to pages and APIs', async () => {
      const token = await passcodeToken(PASS);
      expect((await middleware(req('/canvas', token))).headers.get('x-middleware-next')).toBe('1');
      expect((await middleware(req('/api/tts', token))).headers.get('x-middleware-next')).toBe('1');
    });

    it('rejects a cookie from an old passcode', async () => {
      const res = await middleware(req('/canvas', await passcodeToken('old-passcode')));
      expect(res.headers.get('location')).toBe('http://localhost:3000/');
    });

    it('?preview=off signs out', async () => {
      const res = await middleware(req('/canvas?preview=off', await passcodeToken(PASS)));
      expect(res.headers.get('location')).toBe('http://localhost:3000/');
      expect(res.headers.get('set-cookie')).toMatch(new RegExp(`${PREVIEW_COOKIE}=;`));
    });

    it('leaves public pages alone', async () => {
      expect((await middleware(req('/privacy'))).headers.get('x-middleware-next')).toBe('1');
    });
  });

  it('blocks everything gated in production when no passcode is set', async () => {
    delete env().PREVIEW_PASSCODE;
    env().NODE_ENV = 'production';
    const res = await middleware(req(`/canvas?preview=anything`));
    expect(res.headers.get('location')).toBe('http://localhost:3000/');
  });

  it('is open in development when no passcode is set', async () => {
    delete env().PREVIEW_PASSCODE;
    env().NODE_ENV = 'development';
    expect((await middleware(req('/canvas'))).headers.get('x-middleware-next')).toBe('1');
  });
});

describe('WrongGuessLimiter', () => {
  it('locks an IP out after 5 wrong guesses for the rest of the window', () => {
    const l = new WrongGuessLimiter();
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) l.recordWrong('a', t0);
    expect(l.lockedFor('a', t0)).toBe(0);
    l.recordWrong('a', t0);
    expect(l.lockedFor('a', t0)).toBe(WRONG_GUESS_WINDOW_MS / 1000);
    expect(l.lockedFor('b', t0)).toBe(0);
    expect(l.lockedFor('a', t0 + WRONG_GUESS_WINDOW_MS)).toBe(0);
  });

  it('reads the client IP from proxy headers', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }))).toBe('1.2.3.4');
    expect(clientIp(new Headers({ 'x-real-ip': '5.6.7.8' }))).toBe('5.6.7.8');
    expect(clientIp(new Headers())).toBe('unknown');
  });
});

describe('middleware wrong-guess limit', () => {
  const saved = { ...process.env };
  beforeEach(() => {
    env().PREVIEW_PASSCODE = PASS;
  });
  afterEach(() => {
    process.env = { ...saved };
    jest.useRealTimers();
  });

  it('refuses even the right passcode after 5 wrong guesses, for that IP only', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await middleware(req(`/canvas?preview=${1000 + i}`));
      expect(res.headers.get('location')).toBe('http://localhost:3000/');
    }
    const locked = await middleware(req(`/canvas?preview=${PASS}`));
    expect(locked.status).toBe(429);
    expect(Number(locked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(locked.cookies.get(PREVIEW_COOKIE)).toBeUndefined();

    const otherIp = await middleware(req(`/canvas?preview=${PASS}`, undefined, '198.51.100.7'));
    expect(otherIp.cookies.get(PREVIEW_COOKIE)?.value).toBe(await passcodeToken(PASS));
  });

  it('lets the IP try again once the 15 minutes pass', async () => {
    jest.useFakeTimers({ now: 5_000_000 });
    for (let i = 0; i < 5; i++) await middleware(req('/canvas?preview=wrong'));
    expect((await middleware(req(`/canvas?preview=${PASS}`))).status).toBe(429);
    jest.setSystemTime(5_000_000 + WRONG_GUESS_WINDOW_MS);
    const res = await middleware(req(`/canvas?preview=${PASS}`));
    expect(res.cookies.get(PREVIEW_COOKIE)?.value).toBe(await passcodeToken(PASS));
  });

  it('does not count the right passcode or sign-outs as wrong guesses', async () => {
    for (let i = 0; i < 6; i++) await middleware(req(`/canvas?preview=${PASS}`));
    for (let i = 0; i < 6; i++) await middleware(req('/canvas?preview=off'));
    expect((await middleware(req(`/canvas?preview=${PASS}`))).cookies.get(PREVIEW_COOKIE)).toBeDefined();
  });
});
