import { NextRequest, NextResponse } from 'next/server';
import { addWaitlistEntry } from '@/lib/services/notion-waitlist';
import { waitlistRateLimiter, getClientIp } from '@/lib/utils/rate-limiter';
import { validateOrigin } from '@/lib/utils/request-validator';
import { HONEYPOT_FIELD } from '@/lib/data/landing-content';

const MAX_EMAIL_LENGTH = 254; // RFC 5321
const MAX_NAME_LENGTH = 100;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// New, repeat and honeypot signups all get this same response, so the form
// can't be used to check whether an email is on the list, and bots get no signal.
const OK = { success: true, message: 'Successfully added to waitlist' };

export async function POST(request: NextRequest) {
  try {
    // Only accept posts from our own pages (blocks scripts posting cross-site).
    if (!validateOrigin(request).valid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const limit = waitlistRateLimiter.check(getClientIp(request));
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again in a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfter ?? 60) } },
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    const { email, name } = body as Record<string, unknown>;

    // Honeypot: a field people never see. Bots that fill every input land here.
    const trap = (body as Record<string, unknown>)[HONEYPOT_FIELD];
    if (typeof trap === 'string' && trap.trim() !== '') {
      return NextResponse.json(OK);
    }

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    if (name !== undefined && (typeof name !== 'string' || name.length > MAX_NAME_LENGTH)) {
      return NextResponse.json({ error: 'Name must be under 100 characters' }, { status: 400 });
    }

    const result = await addWaitlistEntry({
      email: normalizedEmail,
      name: typeof name === 'string' ? name.trim() || undefined : undefined,
    });
    if (!result.success) {
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }

    return NextResponse.json(OK);
  } catch (error: unknown) {
    console.error('Waitlist API error:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
