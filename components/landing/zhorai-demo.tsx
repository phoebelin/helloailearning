'use client';

import { useState } from 'react';
import { FEATURE_ROWS, ZHORAI_COPY, ZHORAI_FACTS, type FactId } from '@/lib/data/landing-content';
import { zhoraiAnswer } from '@/lib/landing/demo-logic';
import { cn } from '@/lib/utils';
import { FeatureRow } from './feature-row';

/** 02 · Learn how AI works: teach Zhorai facts, then ask it a question. Scripted. */
export function LearnRow() {
  const [taught, setTaught] = useState<FactId[]>([]);
  const [answered, setAnswered] = useState(false);
  const { answer, note } = zhoraiAnswer(taught);

  const toggle = (id: FactId) => {
    setTaught((t) => (t.includes(id) ? t.filter((f) => f !== id) : [...t, id]));
    setAnswered(false);
  };

  return (
    <FeatureRow {...FEATURE_ROWS.learn} reverse demoBodyClassName="flex flex-wrap gap-6">
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3">
        <p className="m-0 text-[15px] font-bold">{ZHORAI_COPY.teachStep}</p>
        {ZHORAI_FACTS.map((f) => {
          const on = taught.includes(f.id);
          return (
            <button key={f.id} type="button" className="lp-chip lp-fact" aria-pressed={on} onClick={() => toggle(f.id)}>
              <span className="lp-fact-dot" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              {f.text}
            </button>
          );
        })}
        <p className="m-0 mt-1.5 text-[15px] font-bold">{ZHORAI_COPY.askStep}</p>
        <button type="button" className="lp-btn lp-btn-ink lp-press h-12 rounded-[14px] px-[18px]" onClick={() => setAnswered(true)}>
          {ZHORAI_COPY.askButton}
        </button>
      </div>
      <div className="relative flex min-w-0 flex-[1_1_240px] flex-col gap-3 rounded-[18px] bg-lp-panel p-5" data-testid="zhorai-mind">
        <div className="flex items-center gap-2.5">
          <img src="/images/zhorai.png" alt="Zhorai" className={cn('w-14', answered ? 'lp-bob' : 'lp-hoverbob')} />
          <p className="m-0 text-[13px] font-extrabold uppercase tracking-[0.1em]">{ZHORAI_COPY.mindTitle}</p>
        </div>
        {taught.length === 0 && <p className="lp-hand m-0 text-2xl text-lp-muted">{ZHORAI_COPY.mindEmpty}</p>}
        <div className="flex flex-wrap gap-2">
          {ZHORAI_FACTS.filter((f) => taught.includes(f.id)).map((f) => (
            <span key={f.id} className="lp-pop rounded-[10px] bg-lp-white px-3 py-2 text-sm font-semibold">
              {f.text}
            </span>
          ))}
        </div>
        <div aria-live="polite" className="mt-auto">
          {answered && (
            <div className="lp-slidein flex flex-col gap-1.5 rounded-[14px] bg-lp-ink px-4 py-3.5 text-lp-page" data-testid="zhorai-answer">
              <p className="lp-serif m-0 text-lg leading-[1.35]">{answer}</p>
              <p className="m-0 text-[13px] text-lp-accent">{note}</p>
            </div>
          )}
        </div>
      </div>
    </FeatureRow>
  );
}
