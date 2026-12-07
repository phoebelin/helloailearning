'use client';

import { useEffect, useRef, useState } from 'react';
import { FEATURE_ROWS, SHARE_COPY, SHARE_PEOPLE, SONG, type RecipientId } from '@/lib/data/landing-content';
import { FeatureRow } from './feature-row';

const HEART_PATH = 'M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z';

/** 03 · Share with family & friends: a scripted send. Nothing leaves the page. */
export function ShareRow() {
  const [to, setTo] = useState<RecipientId>('grandma');
  const [sent, setSent] = useState(false);
  const [replied, setReplied] = useState(false);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const person = SHARE_PEOPLE.find((p) => p.id === to) ?? SHARE_PEOPLE[0];

  const clearReply = () => {
    if (replyTimer.current) clearTimeout(replyTimer.current);
    replyTimer.current = null;
  };
  useEffect(() => clearReply, []);

  const pick = (id: RecipientId) => {
    clearReply();
    setTo(id);
    setSent(false);
    setReplied(false);
  };

  const send = () => {
    clearReply();
    setSent(true);
    setReplied(false);
    replyTimer.current = setTimeout(() => setReplied(true), SHARE_COPY.replyMs);
  };

  return (
    <FeatureRow {...FEATURE_ROWS.share} demoBodyClassName="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3.5">
        <div className="flex items-center gap-3.5 rounded-[18px] border-[1.5px] border-lp-hairline p-4">
          <span className="flex size-16 flex-none items-center justify-center rounded-[14px] bg-lp-panel">
            <img src="/images/coda.png" alt="" className="w-[46px]" />
          </span>
          <div>
            <p className="lp-serif m-0 text-[19px]">{SONG.title}</p>
            <p className="m-0 text-[13px] text-lp-muted-2">{SONG.byline}</p>
          </div>
        </div>
        <p className="m-0 mt-1 text-[15px] font-bold">{SHARE_COPY.sendTo}</p>
        <div role="group" aria-label="Recipient" className="flex flex-wrap gap-2">
          {SHARE_PEOPLE.map((p) => (
            <button key={p.id} type="button" className="lp-chip" aria-pressed={p.id === to} onClick={() => pick(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <button type="button" className="lp-btn lp-btn-ink lp-press h-[50px] rounded-[14px] text-base" onClick={send}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 2L11 13" />
            <path d="M22 2l-7 20-4-9-9-4z" />
          </svg>
          {sent ? SHARE_COPY.sent : SHARE_COPY.send(person.label)}
        </button>
      </div>

      <div className="min-w-0 flex-[0_1_230px] rounded-[30px] bg-lp-ink p-2.5 max-sm:w-full max-sm:flex-auto">
        <div className="flex min-h-[340px] flex-col gap-2.5 rounded-[22px] bg-lp-panel px-3.5 py-4" data-testid="share-phone" aria-live="polite">
          <p className="m-0 text-center text-xs font-bold text-lp-muted-2">{person.phone}</p>
          {!sent && <p className="lp-hand my-auto text-center text-[22px] text-lp-muted-2">{SHARE_COPY.waiting}</p>}
          {sent && (
            <div className="lp-slidein flex flex-col gap-2 rounded-2xl bg-lp-white p-3">
              <p className="m-0 text-[13px] font-bold">{SHARE_COPY.message}</p>
              <div className="flex items-center gap-2 rounded-[10px] bg-lp-panel p-2">
                <img src="/images/coda.png" alt="" className="w-[30px]" />
                <span className="text-[13px] font-semibold">{SONG.title}</span>
              </div>
              <span className="text-xs font-bold underline">{SHARE_COPY.openIt}</span>
            </div>
          )}
          {replied && (
            <>
              <div className="lp-slidein max-w-[88%] self-end rounded-[16px_16px_4px_16px] bg-lp-ink px-3 py-2.5 text-[13px] leading-[1.4] text-lp-page" data-testid="share-reply">
                {person.reply}
              </div>
              <div aria-hidden="true" className="relative h-5 w-[60px] self-end">
                <svg className="lp-heart absolute left-0 fill-lp-ink" width="18" height="18" viewBox="0 0 24 24"><path d={HEART_PATH} /></svg>
                <svg className="lp-heart absolute left-5 fill-lp-bar" style={{ animationDelay: '.15s' }} width="14" height="14" viewBox="0 0 24 24"><path d={HEART_PATH} /></svg>
                <svg className="lp-heart absolute left-[38px] fill-lp-ink" style={{ animationDelay: '.3s' }} width="12" height="12" viewBox="0 0 24 24"><path d={HEART_PATH} /></svg>
              </div>
            </>
          )}
        </div>
      </div>
    </FeatureRow>
  );
}
