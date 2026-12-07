'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { candidates, lyricLines, sample, softmax } from '@/lib/song-lab/lyrics-model';
import { readPrompt } from '@/lib/song-lab/prompt-reader';
import { TRY_IT_COPY, TRY_IT_PROMPTS, WRITE_INTERVAL_MS } from '@/lib/data/landing-content';
import { guessLabel, isSpecialToken, parentPhase } from '@/lib/landing/demo-logic';
import type { LyricToken } from '@/types/song-lab';
import { cn } from '@/lib/utils';
import { BrowserFrame } from './browser-frame';
import { ParentPrompt } from './parent-prompt';

/** Temperature is fixed at 1 on the landing page: no Surprise slider (PRD 0007 §4.3). */
const TEMPERATURE = 1;

/**
 * "Try it": a kid's screen running the real Song Lab lyrics model, next to the
 * parent's phone. Runs entirely in the browser; nothing is sent anywhere.
 */
export function SongLabTryIt() {
  const [prompt, setPrompt] = useState<string>(TRY_IT_PROMPTS[0]);
  const [tokens, setTokens] = useState<LyricToken[]>([]);
  const [writing, setWriting] = useState(false);
  const [asked, setAsked] = useState(false);

  // The "Let it finish" writer reads these between ticks.
  const tokensRef = useRef<LyricToken[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const topic = readPrompt(prompt).topic;
  const topicRef = useRef(topic);
  topicRef.current = topic;

  const setLyric = useCallback((next: LyricToken[]) => {
    tokensRef.current = next;
    setTokens(next);
    setAsked(false);
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setWriting(false);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const c = candidates(tokens, topic);
  const ended = c.length === 0;
  const guesses = ended ? [] : softmax(c, TEMPERATURE).slice(0, 3);
  const lines = lyricLines(tokens);
  const phase = parentPhase(tokens.length, ended);

  const pickPrompt = (p: string) => {
    stop();
    setPrompt(p);
    setLyric([]);
  };

  const pickGuess = (tok: LyricToken) => {
    stop();
    setLyric([...tokensRef.current, tok]);
  };

  const letItFinish = () => {
    if (timerRef.current || ended) return; // only one writer at a time
    setWriting(true);
    timerRef.current = setInterval(() => {
      const cc = candidates(tokensRef.current, topicRef.current);
      if (!cc.length) {
        stop();
        return;
      }
      setLyric([...tokensRef.current, sample(cc, TEMPERATURE)]);
    }, WRITE_INTERVAL_MS);
  };

  const startOver = () => {
    stop();
    setLyric([]);
  };

  return (
    <section id="try" aria-label={TRY_IT_COPY.sectionLabel} className="lp-wallpaper mb-[104px] mt-6 scroll-mt-20 px-4 py-14 sm:px-6 sm:py-[88px]">
      <div className="relative mx-auto max-w-[1120px]">
        <BrowserFrame
          address={TRY_IT_COPY.address}
          size="lg"
          bodyClassName="lp-dotgrid relative flex flex-col gap-7 px-4 pb-9 pt-8 sm:px-8 sm:pt-12"
        >
          <img
            src="/images/coda.png"
            alt=""
            className={cn('absolute bottom-4 right-7 hidden w-[84px] lg:block', writing ? 'lp-bob' : 'lp-hoverbob')}
            data-testid="try-coda"
            data-writing={writing}
          />

          <div className="flex flex-wrap items-start justify-center gap-8">
            {/* KID: Song Lab lyrics card */}
            <div className="flex min-w-0 max-w-[640px] flex-[1_1_520px] flex-col gap-2.5 text-left">
              <p className="lp-hand m-0 text-[26px] text-lp-ink">{TRY_IT_COPY.kidLabel}</p>
              <div className="lp-ledge flex flex-col gap-5 rounded-3xl bg-lp-white p-5 sm:p-[26px]">
                <div className="flex flex-col gap-2.5">
                  <p className="m-0 text-[15px] font-bold">{TRY_IT_COPY.pickIdea}</p>
                  <div role="group" aria-label="Song idea" className="flex flex-wrap gap-2">
                    {TRY_IT_PROMPTS.map((p) => (
                      <button key={p} type="button" className="lp-chip px-3.5 text-sm" aria-pressed={p === prompt} onClick={() => pickPrompt(p)}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-px bg-lp-hairline" />

                <div className="lp-serif min-h-[104px] text-[22px] leading-[1.45] sm:text-[26px]" data-testid="try-lyric" aria-live="polite">
                  {lines.map((words, li) => (
                    <div key={li} className="flex flex-wrap items-baseline gap-x-[9px]">
                      {words.map((w, wi) => (
                        <span key={wi} className="lp-fadeup" data-testid="try-word">
                          {w}
                        </span>
                      ))}
                      {!ended && li === lines.length - 1 && <span className="lp-blank" aria-hidden="true" />}
                    </div>
                  ))}
                  {ended && (
                    <span className="lp-hand lp-pop mt-1.5 inline-block text-2xl text-lp-ink" data-testid="try-ended">
                      {TRY_IT_COPY.ended}
                    </span>
                  )}
                </div>

                {!ended && (
                  <div className="flex flex-col gap-2" data-testid="try-guesses">
                    <p className="m-0 text-[15px] font-bold">
                      {TRY_IT_COPY.guessesLead} <span className="font-normal text-lp-muted">{TRY_IT_COPY.guessesTap}</span>
                    </p>
                    {guesses.map(([tok, p], i) => {
                      const pct = Math.round(p * 100);
                      return (
                        <button key={i} type="button" className="lp-guess" onClick={() => pickGuess(tok)}>
                          <span className={cn('w-[88px] shrink-0 text-base font-bold', isSpecialToken(tok) && 'italic')}>{guessLabel(tok)}</span>
                          <span className="lp-bar-track" aria-hidden="true">
                            <span className={cn('lp-bar', i === 0 && 'lp-bar-top')} style={{ width: `${Math.max(2, pct)}%` }} />
                          </span>
                          <span className="w-11 text-right text-[15px] tabular-nums">{pct}%</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button type="button" className="lp-btn lp-btn-outline lp-press h-[46px] px-[18px]" onClick={letItFinish} disabled={ended} aria-busy={writing}>
                    {writing ? TRY_IT_COPY.writing : TRY_IT_COPY.letItFinish}
                  </button>
                  <button type="button" className="lp-btn lp-btn-link lp-press h-[46px] px-3.5" onClick={startOver}>
                    {TRY_IT_COPY.startOver}
                  </button>
                </div>
              </div>
            </div>

            <ParentPrompt phase={phase} topGuess={guesses[0]?.[0] ?? null} asked={asked} onToggleAsked={() => setAsked((a) => !a)} />
          </div>

          <p className="m-0 text-center text-[15px] text-lp-muted">{TRY_IT_COPY.caption}</p>
        </BrowserFrame>
      </div>
    </section>
  );
}
