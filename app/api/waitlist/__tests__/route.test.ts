/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const addWaitlistEntry = jest.fn();
jest.mock('@/lib/services/notion-waitlist', () => ({
  addWaitlistEntry: (...args: unknown[]) => addWaitlistEntry(...args),
}));

let ipCounter = 0;

function makeRequest(body: unknown, opts: { origin?: string | null; ip?: string } = {}) {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    host: 'example.test',
    'x-forwarded-for': opts.ip ?? `10.0.0.${++ipCounter}`,
  };
  if (opts.origin !== null) headers.origin = opts.origin ?? 'http://example.test';
  return new NextRequest('http://example.test/api/waitlist', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function post(body: unknown, opts?: Parameters<typeof makeRequest>[1]) {
  const { POST } = await import('../route');
  const res = await POST(makeRequest(body, opts));
  return { status: res.status, json: await res.json() };
}

beforeEach(() => {
  addWaitlistEntry.mockReset();
  addWaitlistEntry.mockResolvedValue({ success: true, duplicate: false });
});

describe('POST /api/waitlist', () => {
  it('adds a normalized email', async () => {
    const { status, json } = await post({ email: '  Parent@Example.COM ' });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(addWaitlistEntry).toHaveBeenCalledWith({ email: 'parent@example.com', name: undefined });
  });

  it('answers a duplicate exactly like a new signup', async () => {
    const fresh = await post({ email: 'a@example.com' });
    addWaitlistEntry.mockResolvedValue({ success: true, duplicate: true });
    const repeat = await post({ email: 'a@example.com' });
    expect(repeat).toEqual(fresh);
  });

  it('silently accepts and drops honeypot submissions', async () => {
    const { status, json } = await post({ email: 'bot@example.com', website: 'http://spam.example' });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(addWaitlistEntry).not.toHaveBeenCalled();
  });

  it('rejects cross-site and header-less requests', async () => {
    expect((await post({ email: 'a@example.com' }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await post({ email: 'a@example.com' }, { origin: null })).status).toBe(403);
    expect(addWaitlistEntry).not.toHaveBeenCalled();
  });

  it('rate limits one IP after 5 attempts', async () => {
    const ip = '192.168.50.1';
    for (let i = 0; i < 5; i++) {
      expect((await post({ email: `p${i}@example.com` }, { ip })).status).toBe(200);
    }
    const blocked = await post({ email: 'p6@example.com' }, { ip });
    expect(blocked.status).toBe(429);
    expect(addWaitlistEntry).toHaveBeenCalledTimes(5);
  });

  it.each([
    [{}, 400],
    [{ email: 42 }, 400],
    [{ email: 'not-an-email' }, 400],
    [{ email: `${'a'.repeat(250)}@example.com` }, 400],
    [{ email: 'a@example.com', name: 'x'.repeat(101) }, 400],
    ['{bad json', 400],
  ])('rejects invalid body %#', async (body, status) => {
    expect((await post(body)).status).toBe(status);
    expect(addWaitlistEntry).not.toHaveBeenCalled();
  });

  it('returns a generic 500 when Notion fails', async () => {
    addWaitlistEntry.mockResolvedValue({ success: false, error: 'Failed to add to waitlist' });
    const { status, json } = await post({ email: 'a@example.com' });
    expect(status).toBe(500);
    expect(json.error).toBe('Something went wrong. Please try again.');
  });
});
