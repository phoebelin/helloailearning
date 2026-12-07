'use client';

import { NAV_LINKS, WAITLIST_COPY } from '@/lib/data/landing-content';
import { useWaitlist } from '@/lib/context/waitlist-context';
import { landingFontVars } from './fonts';

/**
 * Landing-only nav (PRD 0007 §4.1). The shared components/nav.tsx stays as-is
 * for the other routes. "Join the waitlist" signals the hero form, which
 * scrolls itself into view and focuses its input.
 */
export function LandingNav() {
  const { openWaitlist } = useWaitlist();

  return (
    <header className={`${landingFontVars} w-full bg-lp-page/90 font-[family-name:var(--font-lp-sans)] text-lp-ink backdrop-blur-sm`}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-[22px]">
        <a href="#top" className="lp-serif text-[20px] text-lp-ink no-underline sm:text-[22px]">
          Hello AI Learning
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-7 text-[15px] font-semibold">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hidden text-lp-ink no-underline md:inline">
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
