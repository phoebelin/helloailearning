'use client';

import { TRY_IT_COPY } from '@/lib/data/landing-content';
import { parentPrompt, type ParentPhase } from '@/lib/landing/demo-logic';
import type { LyricToken } from '@/types/song-lab';
import { cn } from '@/lib/utils';

interface ParentPromptProps {
  phase: ParentPhase;
  topGuess: LyricToken | null;
  asked: boolean;
  onToggleAsked: () => void;
}

/** The parent's phone: an "Ask them now" question that follows what the kid is doing. */
export function ParentPrompt({ phase, topGuess, asked, onToggleAsked }: ParentPromptProps) {
  const { question, hint } = parentPrompt(phase, topGuess);

  return (
    <div className="flex min-w-0 flex-[0_1_300px] flex-col gap-2.5 text-left max-md:w-full max-md:max-w-[640px]">
      <p className="lp-hand m-0 text-[26px] text-lp-ink">{TRY_IT_COPY.parentLabel}</p>
      <div className="lp-ledge rounded-[34px] bg-lp-ink p-3.5">
        <div className="flex min-h-[260px] flex-col gap-3.5 rounded-3xl bg-lp-white p-[22px]" data-testid="parent-prompt">
          <div className="flex items-center gap-2.5">
            <img src="/images/zhorai.png" alt="" className="w-[34px]" />
            <span className="text-xs font-extrabold uppercase tracking-[0.1em] text-lp-ink">{TRY_IT_COPY.askThemNow}</span>
          </div>
          {/* Re-keyed on every change so the new question slides in. */}
          <div key={question} className="lp-slidein flex flex-col gap-2" aria-live="polite">
            <p className="lp-serif m-0 text-[23px] leading-[1.22]">{question}</p>
            <p className="m-0 text-sm leading-normal text-lp-muted-2">{hint}</p>
          </div>
          <button
            type="button"
            onClick={onToggleAsked}
            aria-pressed={asked}
            className={cn('lp-btn lp-press mt-auto h-11', asked ? 'bg-lp-panel text-lp-ink' : 'lp-btn-ink')}
          >
            {asked && (
              <svg className="lp-pop" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12l5 5L20 7" />
              </svg>
            )}
            {asked ? TRY_IT_COPY.askedDone : TRY_IT_COPY.askedIt}
          </button>
        </div>
      </div>
    </div>
  );
}
