'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ANIMATION_COPY,
  CREATE_TABS,
  DEFAULT_CREATE_TAB,
  FEATURE_ROWS,
  SONG,
  STORY_COPY,
  STORY_PAGES,
  type CreateTab,
} from '@/lib/data/landing-content';
import { cn } from '@/lib/utils';
import { FeatureRow } from './feature-row';

/** 01 · Create with AI: the Story / Music / Animation switch drives the demo window. */
export function CreateRow() {
  const [tab, setTab] = useState<CreateTab>(DEFAULT_CREATE_TAB);
  const index = CREATE_TABS.findIndex((t) => t.id === tab);
  const row = FEATURE_ROWS.create;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = CREATE_TABS[(index + step + CREATE_TABS.length) % CREATE_TABS.length];
    setTab(next.id);
    document.getElementById(`create-tab-${next.id}`)?.focus();
  };

  const tabs = (
    <div role="tablist" aria-label="Project type" className="lp-seg mt-1" onKeyDown={onKeyDown}>
      <span aria-hidden="true" className="lp-seg-pill" style={{ left: `calc(4px + ${index} * (100% - 8px) / 3)` }} />
      {CREATE_TABS.map((t) => (
        <button
          key={t.id}
          id={`create-tab-${t.id}`}
          type="button"
          role="tab"
          aria-selected={t.id === tab}
          aria-controls="create-panel"
          tabIndex={t.id === tab ? 0 : -1}
          className="lp-seg-tab"
          onClick={() => setTab(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  return (
    <FeatureRow {...row} extra={tabs} demoBodyClassName="flex flex-col gap-5">
      {/* Each demo unmounts on switch, which also clears its timers. */}
      <div id="create-panel" role="tabpanel" aria-labelledby={`create-tab-${tab}`} data-testid={`create-${tab}`}>
        {tab === 'story' && <StoryDemo />}
        {tab === 'music' && <MusicDemo />}
        {tab === 'anim' && <AnimationDemo />}
      </div>
    </FeatureRow>
  );
}

function StoryDemo() {
  const [page, setPage] = useState(0);
  const p = STORY_PAGES[page];
  const last = page === STORY_PAGES.length - 1;

  return (
    <div className="lp-fadeup flex flex-col gap-4">
      <div className="flex flex-wrap overflow-hidden rounded-[14px] border border-lp-hairline">
        <div className="relative min-h-[240px] flex-[1_1_240px] overflow-hidden bg-lp-panel">
          <span aria-hidden="true" className="absolute right-[26px] top-[22px] size-[46px] rounded-full bg-lp-ledge" />
          <span aria-hidden="true" className="absolute -bottom-[60px] -left-[10%] -right-[10%] h-[120px] rounded-[50%] bg-lp-ledge" />
          <img key={p.img} src={p.img} alt={p.alt} className="lp-pop absolute bottom-[22px] left-1/2 -ml-[55px] w-[110px]" />
        </div>
        <div className="flex flex-[1_1_220px] flex-col justify-between gap-4 bg-lp-page p-6">
          <p key={page} className="lp-serif lp-fadeup m-0 text-[22px] leading-[1.35]" aria-live="polite">
            {p.text}
          </p>
          <span className="text-[13px] text-lp-muted-2">{STORY_COPY.pageOf(page + 1, STORY_PAGES.length)}</span>
        </div>
      </div>
      <div className="flex gap-2.5">
        <button type="button" className="lp-btn lp-btn-quiet lp-press px-4" onClick={() => setPage((n) => Math.max(0, n - 1))} disabled={page === 0}>
          {STORY_COPY.back}
        </button>
        <button type="button" className="lp-btn lp-btn-ink lp-press px-[18px]" onClick={() => setPage((n) => (n + 1) % STORY_PAGES.length)}>
          {last ? STORY_COPY.again : STORY_COPY.next}
        </button>
      </div>
    </div>
  );
}

function MusicDemo() {
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => setLine((l) => (l + 1) % SONG.lines.length), SONG.lineMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    };
  }, [playing]);

  return (
    <div className="lp-fadeup flex flex-col gap-[18px]">
      <div className="flex items-center gap-4">
        <span className="flex size-[72px] flex-none items-center justify-center rounded-2xl bg-lp-panel">
          <img src="/images/coda.png" alt="" className="w-[52px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="lp-serif m-0 text-[22px]">{SONG.title}</p>
          <p className="m-0 text-sm text-lp-muted-2">{SONG.subtitle}</p>
        </div>
        <button
          type="button"
          className="lp-btn lp-btn-ink lp-press size-14 flex-none rounded-full p-0"
          aria-label={playing ? SONG.pause : SONG.play}
          aria-pressed={playing}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          )}
        </button>
      </div>
      <div aria-hidden="true" className={cn('flex h-14 items-end gap-1', !playing && 'lp-paused')}>
        {SONG.eq.map((h, k) => (
          <span
            key={k}
            className={cn('lp-eq', !playing && 'lp-paused')}
            style={{ height: `${h}%`, animationDelay: `${(-(k * 0.11)).toFixed(2)}s` }}
          />
        ))}
      </div>
      <div className="lp-serif flex flex-col gap-1.5 text-[19px] leading-[1.4] sm:text-[21px]" data-testid="music-lyrics">
        {SONG.lines.map((l, k) => (
          <span key={l} className="lp-lyric" data-current={k === line}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

function AnimationDemo() {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="lp-fadeup flex flex-col gap-4">
      <div className="relative h-[230px] overflow-hidden rounded-[14px] bg-lp-panel">
        <span aria-hidden="true" className="absolute left-[30px] top-6 h-7 w-[90px] rounded-[14px] bg-lp-white" />
        <span aria-hidden="true" className="absolute left-[70px] top-3 h-[30px] w-[50px] rounded-[15px] bg-lp-white" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[54px] bg-lp-ledge" />
        <div className={cn('lp-walk absolute bottom-[30px] left-0 w-full', !playing && 'lp-paused')} data-testid="anim-walker" data-playing={playing}>
          <img src={ANIMATION_COPY.img} alt={ANIMATION_COPY.alt} className="lp-hop w-[120px]" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className="lp-btn lp-btn-ink lp-press flex-none px-[18px]" aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>
          {playing ? ANIMATION_COPY.pause : ANIMATION_COPY.play}
        </button>
        <div aria-hidden="true" className="flex flex-1 gap-1.5 overflow-hidden">
          {ANIMATION_COPY.frames.map((x) => (
            <span key={x} className="relative h-11 flex-1 overflow-hidden rounded-lg border-[1.5px] border-lp-hairline bg-lp-panel">
              <img src={ANIMATION_COPY.img} alt="" className="absolute bottom-1 w-[22px] max-w-none" style={{ left: x }} />
            </span>
          ))}
        </div>
      </div>
      <p className="m-0 text-sm text-lp-muted-2">{ANIMATION_COPY.caption}</p>
    </div>
  );
}
