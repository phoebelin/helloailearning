'use client';

import type { MouseEvent } from 'react';
import { NAV_LINKS, NAV_WORDMARK, WAITLIST_COPY } from '@/lib/data/landing-content';
import { useWaitlist } from '@/lib/context/waitlist-context';
import { scrollToHash } from '@/lib/landing/smooth-scroll';
import { landingFontVars } from './fonts';

/**
 * Landing-only nav (PRD 0007 §4.1). The shared components/nav.tsx stays as-is
 * for the other routes. "Join the waitlist" signals the hero form, which
 * scrolls itself into view and focuses its input.
 */
export function LandingNav() {
  const { openWaitlist } = useWaitlist();

  // Eased scroll to the section instead of the browser's instant jump.
  const onAnchorClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (scrollToHash(e.currentTarget.hash)) e.preventDefault();
  };

  return (
    <header className={`${landingFontVars} w-full bg-lp-page/90 font-[family-name:var(--font-lp-sans)] text-lp-ink backdrop-blur-sm`}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-[22px]">
        <a href="#top" onClick={onAnchorClick} className="lp-serif text-[20px] text-lp-ink no-underline sm:text-[22px]">
          {NAV_WORDMARK}
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-7 text-[15px] font-semibold">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={onAnchorClick} className="hidden text-lp-ink no-underline md:inline">
              {l.label}
            </a>
          ))}
          <button type="button" onClick={openWaitlist} className="lp-btn lp-btn-ink lp-press rounded-[14px] px-[22px] text-[15px]">
            {WAITLIST_COPY.button}
          </button>
        </nav>
      </div>
    </header>
  );
}
