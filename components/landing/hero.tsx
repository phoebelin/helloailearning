import { HERO_COPY } from '@/lib/data/landing-content';
import { WaitlistForm } from './landing-waitlist';

/** Eyebrow, headline, subhead and the front-and-center waitlist form (PRD 0007 §4.2). */
export function LandingHero() {
  return (
    <section
      id="top"
      className="mx-auto flex max-w-[1200px] scroll-mt-24 flex-col items-center gap-[22px] px-4 pb-10 pt-8 text-center sm:px-6 sm:pt-14"
    >
      <p className="lp-hand m-0 -rotate-2 text-[26px] text-lp-ink sm:text-[30px]">{HERO_COPY.eyebrow}</p>
      <h1 className="lp-h1">
        {HERO_COPY.titleLead}
        <span className="lp-highlight">{HERO_COPY.titleHighlight}</span>
      </h1>
      <p className="m-0 max-w-[660px] text-lg leading-[1.55] text-lp-muted sm:text-xl">{HERO_COPY.subhead}</p>
      <WaitlistForm variant="hero" listenForOpen />
    </section>
  );
}
