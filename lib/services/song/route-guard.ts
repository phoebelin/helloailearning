/**
 * Shared security prelude for the song routes, mirroring app/api/tts:
 * origin check → per-IP + global rate limit. Returns a response to send on
 * failure, or null to continue.
 */

import { NextResponse } from 'next/server';
import { getClientIp, type RateLimiter } from '@/lib/utils/rate-limiter';
import { validateOrigin } from '@/lib/utils/request-validator';

export function songError(status: number, code: string, error: string, headers?: Record<string, string>) {
  return NextResponse.json({ error, code }, { status, headers });
}

export function guardSongRequest(request: Request, limiter: RateLimiter, label: string): NextResponse | null {
  const origin = validateOrigin(request);
  if (!origin.valid) {
    console.warn(`${label}: origin validation failed`);
    return songError(403, 'forbidden', 'Forbidden: Invalid origin');
  }
  const limit = limiter.check(getClientIp(request));
  if (!limit.allowed) {
    console.warn(`${label}: rate limit exceeded`);
    return songError(429, 'rate_limited', 'Too many requests. Please try again later.', {
      'Retry-After': String(limit.retryAfter ?? 60),
    });
  }
  return null;
}

export async function readJson(request: Request): Promise<unknown | undefined> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
