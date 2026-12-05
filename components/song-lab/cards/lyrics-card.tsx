'use client';

import React from 'react';
import { ModelCard } from '../model-card';
import { LabButton } from '../lab-button';
import { useSongLab } from '@/lib/context/song-lab-context';
import { candidates, lyricLines, softmax, surpriseLevel } from '@/lib/song-lab/lyrics-model';
import { END, NEW_LINE } from '@/lib/data/song-lab-data';
import { LYRICS_COPY } from '@/lib/data/song-lab-copy';

const tokenLabel = (t: string) => (t === NEW_LINE ? LYRICS_COPY.newLine : t === END ? LYRICS_COPY.theEnd : t);

export function LyricsCard() {
  const { tokens, intent, temperature, setTemperature, pickToken, letItPick, writeRest, startOver } = useSongLab();
  const c = candidates(tokens, intent.topic);
  const guesses = c.length ? softmax(c, temperature).slice(0, 4) : [];
  const lines = lyricLines(tokens);
  const last = tokens[tokens.length - 1];
  const gapOnNewLine = tokens.length === 0 || last === NEW_LINE;

  return (
    <ModelCard id="lyrics">
      <p className="sl-lyric" data-testid="sl-lyric" aria-live="polite">
        {lines.map((line, i) => (
          <React.Fragment key={i}>
            {i > 0 && <br />}
            {line.map((w, j) => (
              <React.Fragment key={j}>
                {j > 0 && ' '}
                <span className="sl-w">{w}</span>
              </React.Fragment>
            ))}
          </React.Fragment>
        ))}
        {c.length > 0 && (
          <>
            {!gapOnNewLine && ' '}
            <span className="sl-gap" aria-label="next word" />
          </>
        )}
      </p>
      <div role="group" aria-label={LYRICS_COPY.barsLabel} data-testid="sl-lyric-bars">
        {guesses.length ? (
          guesses.map(([w, p]) => (
            <button key={w} type="button" className="sl-pick" onClick={() => pickToken(w)} aria-label={`${tokenLabel(w)}, ${Math.round(p * 100)}%`}>
              <span>{tokenLabel(w)}</span>
              <span className="sl-track"><span className="sl-fill" style={{ width: `${(p * 100).toFixed(1)}%` }} /></span>
              <span className="sl-pct">{Math.round(p * 100)}%</span>
            </button>
          ))
        ) : (
          <p className="sl-simp">{LYRICS_COPY.finished}</p>
        )}
      </div>
      <div className="sl-ctl">
        <label htmlFor="sl-temp">{LYRICS_COPY.surprise}</label>
        <input id="sl-temp" className="sl-range" type="range" min={0.3} max={2.5} step={0.1} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
        <output htmlFor="sl-temp">{LYRICS_COPY.surpriseLevels[surpriseLevel(temperature)]}</output>
      </div>
      <div className="sl-row">
        <LabButton main small onClick={letItPick} disabled={!c.length}>{LYRICS_COPY.letItPick}</LabButton>
        <LabButton small onClick={() => writeRest()} disabled={!c.length}>{LYRICS_COPY.writeRest}</LabButton>
        <LabButton small onClick={startOver}>{LYRICS_COPY.startOver}</LabButton>
      </div>
    </ModelCard>
  );
}
