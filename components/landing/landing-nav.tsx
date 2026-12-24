'use client';

import type { MouseEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { NAV_LINKS, NAV_WORDMARK, WAITLIST_COPY } from '@/lib/data/landing-content';
import { useWaitlist } from '@/lib/context/waitlist-context';
import { cn } from '@/lib/utils';
import { scrollToHash } from '@/lib/landing/smooth-scroll';
import { landingFontVars } from './fonts';

/**
 * Landing nav (PRD 0007 §4.1), also used by public pages like /privacy so the
 * site looks the same everywhere. On the landing page the links scroll to
 * sections and "Join the waitlist" signals the hero form; on any other page
 * they go back to the landing page (/#section, /?openWaitlist=1) instead.
 */
export function LandingNav() {
  const { openWaitlist } = useWaitlist();
  const router = useRouter();
  const pathname = usePathname();
  const onLanding = pathname === '/';
  const href = (to: string) => (onLanding || to.startsWith('/') ? to : `/${to}`);
  const onJoin = () => (onLanding ? openWaitlist() : router.push('/?openWaitlist=1'));

  // Eased scroll to the section instead of the browser's instant jump.
  const onAnchorClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onLanding || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (scrollToHash(e.currentTarget.hash)) e.preventDefault();
  };

  return (
    <header className={`${landingFontVars} w-full bg-lp-page/90 font-[family-name:var(--font-lp-sans)] text-lp-ink backdrop-blur-sm`}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-[22px]">
        <a href={onLanding ? '#top' : '/'} onClick={onAnchorClick} className="lp-serif text-[20px] text-lp-ink no-underline sm:text-[22px]">
          {NAV_WORDMARK}
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-7 text-[15px] font-semibold">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={href(l.href)}
              onClick={onAnchorClick}
              aria-current={pathname === l.href ? 'page' : undefined}
              className={cn('text-lp-ink no-underline', l.href.startsWith('#') && 'hidden md:inline')}
            >
              {l.label}
            </a>
          ))}
          <button type="button" onClick={onJoin} className="lp-btn lp-btn-ink lp-press rounded-[14px] px-[22px] text-[15px]">
            {WAITLIST_COPY.button}
          </button>
        </nav>
      </div>
    </header>
  );
}
