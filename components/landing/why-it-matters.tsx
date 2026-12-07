import { VALUE_PROPS, WHY_COPY } from '@/lib/data/landing-content';

/** Pastel band with the two sourced stats, then the three value-prop cards (PRD 0007 §4.5). */
export function WhyItMatters() {
  return (
    <section id="impact" className="scroll-mt-20">
      <div className="lp-wallpaper-band text-lp-ink">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-end gap-10 px-4 py-16 sm:px-6 sm:py-24">
          <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-3.5">
            <p className="lp-hand m-0 text-[28px] text-lp-ink">{WHY_COPY.eyebrow}</p>
            <h2 className="lp-h2 [font-size:clamp(28px,3.2vw,40px)]">{WHY_COPY.title}</h2>
          </div>
          {WHY_COPY.stats.map((s) => (
            <div key={s.value} className="lp-stat-rule flex min-w-0 flex-[1_1_200px] flex-col gap-2 pl-6">
              <span className="lp-serif text-[52px] leading-none text-lp-ink sm:text-[64px]">{s.value}</span>
              <span className="text-base leading-[1.45] text-lp-body-2">{s.text}</span>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-[13px] text-lp-muted">
                {s.source}
              </a>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-6 px-4 pb-[104px] pt-20 sm:px-6">
        {VALUE_PROPS.map((v, i) => (
          <div key={v.title} className="lp-card-shadow flex flex-col gap-3.5 rounded-[28px] bg-lp-white p-7 sm:p-9">
            <span aria-hidden="true" className="lp-serif flex size-14 items-center justify-center rounded-full bg-lp-ink text-[26px] text-lp-page">
              {i + 1}
            </span>
            <h3 className="lp-serif m-0 text-[22px] sm:text-[24px]">
              <span className="lp-sr-only">{i + 1}. </span>
              {v.title}
            </h3>
            <p className="m-0 text-[17px] leading-normal text-lp-muted">{v.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
