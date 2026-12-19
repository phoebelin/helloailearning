'use client';

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { HONEYPOT_FIELD, WAITLIST_COPY } from '@/lib/data/landing-content';
import { useWaitlist } from '@/lib/context/waitlist-context';
import { cn } from '@/lib/utils';

interface LandingWaitlistValue {
  /** True once any form on the page has signed up; both forms show success. */
  joined: boolean;
  /** POSTs the email (+ honeypot value) to /api/waitlist. Resolves to an error message, or null on success. */
  join: (email: string, honeypot?: string) => Promise<string | null>;
}

const LandingWaitlistContext = createContext<LandingWaitlistValue | null>(null);

/**
 * Shared signup state for the landing page's two waitlist forms (hero and
 * closing CTA), so a signup in either place shows success in both. Collects a
 * parent email only (PRD 0007 §7, COPPA); `name` stays optional on the API.
 */
export function LandingWaitlistProvider({ children }: { children: ReactNode }) {
  const [joined, setJoined] = useState(false);

  const join = useCallback(async (email: string, honeypot = '') => {
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The honeypot key is only sent when a bot filled it in.
        body: JSON.stringify(honeypot ? { email, [HONEYPOT_FIELD]: honeypot } : { email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return (data as { error?: string }).error || WAITLIST_COPY.fallbackError;
      setJoined(true);
      return null;
    } catch {
      return WAITLIST_COPY.fallbackError;
    }
  }, []);

  return <LandingWaitlistContext.Provider value={{ joined, join }}>{children}</LandingWaitlistContext.Provider>;
}

export function useLandingWaitlist() {
  const ctx = useContext(LandingWaitlistContext);
  if (!ctx) throw new Error('useLandingWaitlist must be used within a LandingWaitlistProvider');
  return ctx;
}

interface WaitlistFormProps {
  /** hero: one raised white bar. cta: input + button side by side. */
  variant: 'hero' | 'cta';
  /** The hero form answers the nav's "Join the waitlist": scroll into view and focus. */
  listenForOpen?: boolean;
}

export function WaitlistForm({ variant, listenForOpen = false }: WaitlistFormProps) {
  const { joined, join } = useLandingWaitlist();
  const { openSignal } = useWaitlist();
  const lastSignal = useRef(openSignal);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const inputId = `${id}-email`;
  const errorId = `${id}-error`;

  // Skipped on mount so the initial signal value doesn't steal focus.
  useEffect(() => {
    if (!listenForOpen || openSignal === lastSignal.current) return;
    lastSignal.current = openSignal;
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    inputRef.current?.focus({ preventScroll: true });
  }, [openSignal, listenForOpen]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const value = email.trim();
    if (!value) {
      setError(WAITLIST_COPY.emptyError);
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const trap = (formRef.current?.elements.namedItem(HONEYPOT_FIELD) as HTMLInputElement | null)?.value ?? '';
    const err = await join(value, trap);
    setBusy(false);
    if (err) setError(err);
  };

  const hero = variant === 'hero';

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {joined ? (
        <p
          role="status"
          className={cn('lp-hand lp-pop m-0 text-lp-ink', hero ? 'mt-1.5 text-[34px]' : 'text-[36px]')}
          data-testid={`waitlist-success-${variant}`}
        >
          {WAITLIST_COPY.success}
        </p>
      ) : (
        <form
          ref={formRef}
          onSubmit={onSubmit}
          noValidate
          data-testid={`waitlist-form-${variant}`}
          className={cn(
            'flex w-full flex-wrap justify-center gap-2.5',
            hero
              ? 'lp-ledge-sm mt-1.5 max-w-[580px] rounded-[20px] border-[1.5px] border-lp-border bg-lp-white p-2'
              : 'max-w-[520px]',
          )}
        >
          <label htmlFor={inputId} className="lp-sr-only">
            {WAITLIST_COPY.label}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="email"
            name="email"
            autoComplete="email"
            placeholder={WAITLIST_COPY.placeholder}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              'min-w-0 flex-[1_1_240px] rounded-[14px] bg-lp-white px-[18px] text-lp-ink',
              hero ? 'h-[60px] border-0 text-[17px]' : 'h-14 border-[1.5px] border-lp-border text-base',
            )}
          />
          {/* Honeypot: off-screen, skipped by keyboard and screen readers. */}
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="lp-sr-only"
            defaultValue=""
          />
          <button
            type="submit"
            disabled={busy}
            className={cn(
              'lp-btn lp-btn-ink lp-press rounded-[14px]',
              hero ? 'h-[60px] px-[30px] text-[17px]' : 'h-14 px-[26px] text-base',
            )}
          >
            {busy ? WAITLIST_COPY.submitting : WAITLIST_COPY.button}
          </button>
        </form>
      )}
      {error && !joined && (
        <p id={errorId} role="alert" className="m-0 text-sm font-semibold text-critical">
          {error}
        </p>
      )}
      <p className="m-0 text-sm text-lp-muted">
        {WAITLIST_COPY.smallPrint} ·{' '}
        <a href={WAITLIST_COPY.privacyHref} className="underline">
          {WAITLIST_COPY.privacyLabel}
        </a>
      </p>
    </div>
  );
}
