'use client';

import { useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { WAITLIST_COPY } from '@/lib/data/landing-content';
import {
  AUDIENCES,
  FAMILY_COMPARE,
  FAMILY_PLANS,
  PRICING_FAQ,
  PRICING_HEADER,
  SCHOOLS_CONTACT_EMAIL,
  SCHOOLS_COPY,
  type AudienceId,
  type FamilyPlan,
} from '@/lib/data/pricing-content';
import { cn } from '@/lib/utils';
import { landingFontVars } from './fonts';
import { LandingNav } from './landing-nav';
import './landing.css';

/** /pricing: header, audience tabs, plan cards, comparison and questions. */
export function PricingPage() {
  const [audience, setAudience] = useState<AudienceId>('families');

  return (
    <AppShell topNav={<LandingNav />} mobileNav={false} contentPadding={0} height="auto" variant="surface">
      <div className={`landing ${landingFontVars}`}>
        <div className="mx-auto flex max-w-[1000px] flex-col gap-16 px-4 pb-24 pt-10 sm:gap-20 sm:px-6 sm:pt-20">
          <header className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="lp-h1">{PRICING_HEADER.title}</h1>
            <p className="m-0 max-w-[400px] text-lg leading-[1.55] text-lp-muted">
              <strong className="block font-semibold text-lp-ink">{PRICING_HEADER.lead}</strong>
              {PRICING_HEADER.body}
            </p>
          </header>

          <div className="flex flex-col gap-8">
            <AudienceTabs value={audience} onChange={setAudience} />
            <div id="pricing-panel" role="tabpanel" aria-labelledby={`pricing-tab-${audience}`}>
              {audience === 'families' ? <Families /> : <Schools />}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function AudienceTabs({ value, onChange }: { value: AudienceId; onChange: (id: AudienceId) => void }) {
  const index = AUDIENCES.findIndex((a) => a.id === value);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const next = AUDIENCES[(index + step + AUDIENCES.length) % AUDIENCES.length].id;
    onChange(next);
    document.getElementById(`pricing-tab-${next}`)?.focus();
  };

  // .lp-seg is built for three tabs; the inline sizes make it two.
  return (
    <div
      role="tablist"
      aria-label="Plans for"
      className="lp-seg w-full"
      style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', maxWidth: 320 }}
      onKeyDown={onKeyDown}
    >
      <span aria-hidden="true" className="lp-seg-pill" style={{ width: 'calc((100% - 8px) / 2)', left: `calc(4px + ${index} * (100% - 8px) / 2)` }} />
      {AUDIENCES.map((a) => (
        <button
          key={a.id}
          id={`pricing-tab-${a.id}`}
          type="button"
          role="tab"
          aria-selected={a.id === value}
          aria-controls="pricing-panel"
          tabIndex={a.id === value ? 0 : -1}
          className="lp-seg-tab"
          onClick={() => onChange(a.id)}
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}

function Families() {
  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <div className="grid gap-5 md:grid-cols-2">
        {FAMILY_PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} />
        ))}
      </div>

      <section aria-labelledby="pricing-compare" className="flex flex-col gap-6">
        <h2 id="pricing-compare" className="lp-h2">
          {FAMILY_COMPARE.title}
        </h2>
        <table className="w-full border-collapse text-left text-base sm:text-lg">
          <thead>
            <tr className="border-b border-lp-border">
              <th scope="col" className="py-4 pr-4 font-normal text-lp-muted">
                {FAMILY_COMPARE.featureLabel}
              </th>
              {FAMILY_PLANS.map((p) => (
                <th key={p.id} scope="col" className="w-[28%] px-2 py-4 text-center font-semibold">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FAMILY_COMPARE.rows.map((r) => (
              <tr key={r.label} className="border-b border-lp-border">
                <th scope="row" className="py-4 pr-4 font-normal">
                  {r.label}
                </th>
                {FAMILY_PLANS.map((p) => (
                  <td key={p.id} className="text-balance px-2 py-4 text-center">
                    {r[p.id] === true ? <Check role="img" aria-label="Included" className="inline size-5" /> : r[p.id]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="pricing-faq" className="flex flex-col gap-6">
        <h2 id="pricing-faq" className="lp-h2">
          {PRICING_FAQ.title}
        </h2>
        <dl className="m-0 border-t border-lp-border">
          {PRICING_FAQ.items.map((f) => (
            <div key={f.q} className="grid gap-2 border-b border-lp-border py-6 md:grid-cols-2 md:gap-8">
              <dt className="text-lg font-semibold">{f.q}</dt>
              <dd className="m-0 text-lg leading-[1.55] text-lp-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function PlanCard({ plan }: { plan: FamilyPlan }) {
  const router = useRouter();

  return (
    <article
      aria-labelledby={`plan-${plan.id}`}
      className={cn(
        'flex flex-col gap-6 rounded-[28px] border-[1.5px] bg-lp-white p-7 sm:p-9',
        plan.featured ? 'lp-card-shadow border-lp-ink' : 'border-lp-border',
      )}
    >
      <div className="flex flex-col gap-2">
        <h2 id={`plan-${plan.id}`} className="m-0 text-lg font-semibold">
          {plan.name}
        </h2>
        <p className="m-0 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[44px] font-semibold leading-none tracking-[-0.02em]">{plan.price}</span>
          <span className="text-base text-lp-muted">{plan.per}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => router.push('/?openWaitlist=1')}
        className={cn('lp-btn lp-press w-full', plan.featured ? 'lp-btn-ink' : 'lp-btn-quiet')}
      >
        {WAITLIST_COPY.button}
      </button>
      <div className="flex flex-1 flex-col gap-5 border-t border-lp-border pt-6">
        {/* The empty line keeps both cards' lists level when side by side. */}
        <p className={cn('m-0 text-base text-lp-muted', !plan.builds && 'max-md:hidden')}>{plan.builds ?? '\u00a0'}</p>
        <p className="m-0">
          <span className="lp-serif block text-[26px] leading-tight">{plan.highlight}</span>
          <span className="text-base text-lp-muted">{plan.highlightNote}</span>
        </p>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-lg leading-[1.4]">
          {plan.features.map((f) => (
            <li key={f} className="flex gap-3">
              <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function Schools() {
  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <section className="lp-wallpaper flex flex-col items-start gap-5 rounded-[28px] p-7 sm:p-12">
        <h2 className="lp-h2">{SCHOOLS_COPY.title}</h2>
        <p className="m-0 max-w-[600px] text-lg leading-[1.55] text-lp-body-2">{SCHOOLS_COPY.body}</p>
        <a href={`mailto:${SCHOOLS_CONTACT_EMAIL}`} className="lp-btn lp-btn-ink lp-press px-[22px]">
          {SCHOOLS_COPY.button}
        </a>
      </section>

      <section aria-labelledby="pricing-schools-plans" className="flex flex-col gap-6">
        <h2 id="pricing-schools-plans" className="lp-h2">
          {SCHOOLS_COPY.plansTitle}
        </h2>
        <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {SCHOOLS_COPY.plans.map((p) => (
            <li key={p.title} className="flex flex-col gap-2 border-t border-lp-border pt-4">
              <h3 className="m-0 text-lg font-semibold">{p.title}</h3>
              <p className="m-0 text-base leading-normal text-lp-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
