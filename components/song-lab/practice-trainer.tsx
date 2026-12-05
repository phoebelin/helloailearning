'use client';

import React, { useState } from 'react';
import { LabButton } from './lab-button';
import { advance, barsToShow, createTrainer, isTie, practise, probabilities, ranked, resetTrainer } from '@/lib/song-lab/trainer';
import { TRAINER_COPY } from '@/lib/data/song-lab-copy';

interface PracticeTrainerProps {
  lines: string[][];
  /** How to show a token (a word, or a code tile). */
  show: (token: string) => React.ReactNode;
  /** "word" or "code". */
  unit: string;
  testId?: string;
}

const pct = (p: number) => Math.round(p * 100);

/**
 * Trial-and-error practice: hide a token, the model guesses (longest bar),
 * check against the real one, adjust. The model is a real counting model, so
 * its guesses genuinely improve.
 */
export function PracticeTrainer({ lines, show, unit, testId }: PracticeTrainerProps) {
  const [s, setS] = useState(() => createTrainer(lines));
  const { item, phase, before, guess } = s;
  const after = phase === 'result' ? probabilities(s, item.context) : before;
  const bars = barsToShow(s);
  const tie = isTie(before);
  const right = s.history.filter(Boolean).length;

  return (
    <div data-testid={testId}>
      <div className="sl-qline" aria-label={`Lyric line with a hidden ${unit}`}>
        {item.line.slice(0, item.pos).map((w, i) => <span key={i}>{show(w)}</span>)}
        <span className={`sl-blank${phase === 'result' ? (s.wasRight ? ' sl-ok' : ' sl-no') : ''}`}>
          {phase === 'result' ? show(item.truth) : '?'}
        </span>
      </div>
      {bars.map((w) => (
        <div className="sl-pick" key={w}>
          <span>
            {show(w)}
            {w === guess && <span className="sl-tag sl-g">{TRAINER_COPY.itsGuess}</span>}
            {phase === 'result' && w === item.truth && <span className="sl-tag sl-r">{TRAINER_COPY.real}</span>}
          </span>
          <span className="sl-track">
            {phase === 'result' && <span className="sl-ghost" style={{ width: `${(before[w] * 100).toFixed(1)}%` }} />}
            <span className="sl-fill" style={{ width: `${(after[w] * 100).toFixed(1)}%` }} />
          </span>
          <span className="sl-pct">{pct(after[w])}%</span>
        </div>
      ))}
      <div aria-live="polite">
        {phase === 'ask' ? (
          <div className="sl-verdict sl-wait">
            {tie ? TRAINER_COPY.allEqual : TRAINER_COPY.longestBar} <b className="sl-inline">{show(ranked(before)[0][0])}</b>.{' '}
            {TRAINER_COPY.pressCheck(unit)}
          </div>
        ) : s.wasRight ? (
          <div className="sl-verdict sl-ok">
            ✓ {TRAINER_COPY.rightVerdict} <span className="sl-inline">{show(guess)}</span>.
            <small>{TRAINER_COPY.rightDetail(pct(before[item.truth]), pct(after[item.truth]))}</small>
          </div>
        ) : (
          <div className="sl-verdict sl-no">
            ✗ Wrong. It guessed <span className="sl-inline">{show(guess)}</span>, {TRAINER_COPY.wrongVerdict(unit)}{' '}
            <span className="sl-inline">{show(item.truth)}</span>.
            <small>
              So it adjusts: <span className="sl-inline">{show(item.truth)}</span> {TRAINER_COPY.wrongDetail(pct(before[item.truth]), pct(after[item.truth]))}
            </small>
          </div>
        )}
      </div>
      <div className="sl-dots">
        <span style={{ marginRight: 4 }}>{TRAINER_COPY.lastTen}</span>
        <span className="sl-dotset" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => {
            const h = s.history[i];
            return h === undefined ? <i key={i} /> : <i key={i} className={h ? 'sl-ok' : 'sl-no'}>{h ? '✓' : '✗'}</i>;
          })}
        </span>
        <span style={{ marginLeft: 4 }}>{TRAINER_COPY.right(right, s.history.length)}</span>
      </div>
      <div className="sl-row">
        <LabButton main small onClick={() => setS(advance)}>{phase === 'ask' ? TRAINER_COPY.check : TRAINER_COPY.next}</LabButton>
        <LabButton small onClick={() => setS((t) => practise(t, 20))}>{TRAINER_COPY.practise20}</LabButton>
        <LabButton small onClick={() => setS(resetTrainer)}>{TRAINER_COPY.reset}</LabButton>
      </div>
      <div className="sl-simp" style={{ marginTop: 6 }}>{TRAINER_COPY.tries(s.tries)}</div>
    </div>
  );
}
