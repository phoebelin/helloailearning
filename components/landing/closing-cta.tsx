'use client';

import { CTA_COPY } from '@/lib/data/landing-content';
import { cn } from '@/lib/utils';
import { WaitlistForm, useLandingWaitlist } from './landing-waitlist';

/** Monsters, closing headline and the second waitlist form (PRD 0007 §4.6). */
export function ClosingCta() {
  const { joined } = useLandingWaitlist();

  return (
    <section id="join" className="scroll-mt-20">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-[22px] px-4 py-20 text-center sm:px-6 sm:py-[104px]">
        <div className="flex items-end gap-2" data-testid="cta-monsters" data-joined={joined}>
          {CTA_COPY.monsters.map((m, i) => (
            <img
              key={m.src}
              src={m.src}
              alt=""
              className={joined ? 'lp-jump' : 'lp-hoverbob'}
              style={{ width: m.width, animationDelay: joined ? `${i * 0.1}s` : undefined }}
            />
          ))}
        </div>
        <h2 className={cn('lp-serif m-0 max-w-[780px] leading-[1.02] [font-size:clamp(30px,3.8vw,48px)]')}>{CTA_COPY.title}</h2>
        <WaitlistForm variant="cta" />
      </div>
    </section>
  );
}
