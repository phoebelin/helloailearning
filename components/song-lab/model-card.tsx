'use client';

import React, { useContext, useState } from 'react';
import { SongLabRevealContext } from './use-canvas-draw';
import { CARD_COPY, HOW_IT_LEARNED, LEARNED_FROM, MORE_LABEL } from '@/lib/data/song-lab-copy';
import { useSongLab } from '@/lib/context/song-lab-context';
import type { MakingCardId, SongLabCardId } from '@/types/song-lab';

function LockIcon() {
  return (
    <svg className="sl-lockicon" viewBox="0 0 14 14" aria-hidden="true">
      <rect x="2" y="6" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Scroll a card into view and flash it. Cards are found by `data-card` inside the same Song Lab. */
export function useJumpToCard() {
  const { setLearningOpen, flashCard, reducedMotion } = useSongLab();
  const reveal = useContext(SongLabRevealContext);
  return (from: HTMLElement, id: SongLabCardId) => {
    setLearningOpen(true);
    const root = from.closest('.song-lab');
    setTimeout(() => {
      const el = root?.querySelector<HTMLElement>(`[data-card="${id}"]`);
      if (el) reveal(el, { smooth: !reducedMotion, block: 'center' });
      flashCard(id, 1600);
    }, 60);
  };
}

interface ModelCardProps {
  id: SongLabCardId;
  children: React.ReactNode;
  /** Replaces the footer note from the copy (e.g. a live status line). */
  footNote?: React.ReactNode;
}

/**
 * The shared card shell: kicker + badge, title, one line of explanation, the
 * card's toy, then a footer with the lock ("How it learned") or a note, and
 * "More" for the extra explanation and what's simplified.
 */
export function ModelCard({ id, children, footNote }: ModelCardProps) {
  const copy = CARD_COPY[id];
  const { activeCard } = useSongLab();
  const [open, setOpen] = useState(false);
  const jump = useJumpToCard();
  const learnedFrom = LEARNED_FROM[id as MakingCardId];
  const hasMore = Boolean(copy.more?.length || copy.simplified);
  const extraId = `sl-extra-${id}`;

  return (
    <section
      className={`sl-card${activeCard === id ? ' sl-active' : ''}`}
      data-card={id}
      aria-labelledby={`sl-title-${id}`}
    >
      <div className="sl-k">
        {copy.kicker}
        {copy.badge && <span className="sl-badge">{copy.badge}</span>}
      </div>
      <h3 id={`sl-title-${id}`}>{copy.title}</h3>
      <p className="sl-say">{copy.say}</p>
      {children}
      <div className="sl-foot">
        {learnedFrom ? (
          <span className="sl-lock">
            <LockIcon />
            <button type="button" className="sl-lockbtn" onClick={(e) => jump(e.currentTarget, learnedFrom)}>
              {HOW_IT_LEARNED}
            </button>
          </span>
        ) : (
          <span className="sl-simp" aria-live="polite">{footNote ?? copy.foot}</span>
        )}
        {hasMore && (
          <button type="button" className="sl-more" aria-expanded={open} aria-controls={extraId} onClick={() => setOpen((o) => !o)}>
            {open ? MORE_LABEL.open : MORE_LABEL.closed}
          </button>
        )}
      </div>
      {hasMore && open && (
        <div className="sl-extra" id={extraId}>
          {copy.more?.map((m, i) => <p key={i}>{m}</p>)}
          {copy.simplified && <p className="sl-simp">Simplified: {copy.simplified}</p>}
        </div>
      )}
    </section>
  );
}
