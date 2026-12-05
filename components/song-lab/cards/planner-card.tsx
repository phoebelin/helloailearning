'use client';

import React, { useState } from 'react';
import { ModelCard } from '../model-card';
import { LabButton } from '../lab-button';
import { CodeGlyph, shortCode } from '../code-tile';
import { usePlayback } from '../use-playback';
import { useSongLab } from '@/lib/context/song-lab-context';
import { baseFrequency, codeId, soundingDegree } from '@/lib/song-lab/planner';
import { noteBlip, renderSong, SONG_SECONDS } from '@/lib/song-lab/synth';
import { playSamples } from '@/lib/song-lab/audio-player';
import { CODE_COUNT, CODE_SECONDS } from '@/lib/data/song-lab-data';
import { PLANNER_COPY } from '@/lib/data/song-lab-copy';
import type { SpecField } from '@/types/song-lab';

function From({ field }: { field: SpecField<unknown> }) {
  return field.fromPrompt ? (
    <span className="sl-from sl-you">{PLANNER_COPY.fromPrompt}</span>
  ) : (
    <span className="sl-from sl-ai">{PLANNER_COPY.guessed}</span>
  );
}

export function PlannerCard() {
  const { spec, codes, seed, shownCodes, writeTune, guessAgain } = useSongLab();
  const [highlight, setHighlight] = useState(-1);
  const playback = usePlayback();

  const hearTune = () =>
    playback(
      renderSong(codes, spec, seed, { voice: 'bare', bass: false }),
      SONG_SECONDS - 0.01,
      (t) => setHighlight(Math.min(CODE_COUNT - 1, Math.floor(t / CODE_SECONDS))),
      () => setHighlight(-1)
    );

  const tapTile = (i: number) => {
    const d = soundingDegree(codes, i);
    if (d !== null) playSamples(noteBlip(d, baseFrequency(spec), spec.key.value === 'minor'));
    setHighlight(i);
  };

  return (
    <ModelCard id="planner">
      <dl className="sl-spec" data-testid="sl-spec">
        <dt>{PLANNER_COPY.tempo}</dt>
        <dd>{spec.tempo.value} {PLANNER_COPY.tempoUnit} <From field={spec.tempo} /></dd>
        <dt>{PLANNER_COPY.mood}</dt>
        <dd>{spec.mood.value} <From field={spec.mood} /></dd>
        <dt>{PLANNER_COPY.instrument}</dt>
        <dd>{spec.instrument.value} <From field={spec.instrument} /></dd>
        <dt>{PLANNER_COPY.key}</dt>
        <dd>{spec.key.value} <From field={spec.key} /></dd>
      </dl>
      <div className="sl-tiles" role="group" aria-label={PLANNER_COPY.codesLabel} data-testid="sl-codes">
        {codes.slice(0, shownCodes).map((c, i) => (
          <button
            key={i}
            type="button"
            className={`sl-tile${i === highlight ? ' sl-hl' : ''}`}
            title={`code ${codeId(c)}`}
            aria-label={`Code ${codeId(c)}`}
            onClick={() => tapTile(i)}
          >
            <CodeGlyph code={c} />
            <span>{shortCode(c)}</span>
          </button>
        ))}
        {Array.from({ length: CODE_COUNT - shownCodes }, (_, i) => <span key={`s${i}`} className="sl-slot" />)}
      </div>
      <div className="sl-row">
        <LabButton main small onClick={writeTune}>{PLANNER_COPY.writeTune}</LabButton>
        <LabButton small onClick={hearTune}>{PLANNER_COPY.hearTune}</LabButton>
        <LabButton small onClick={guessAgain}>{PLANNER_COPY.guessAgain}</LabButton>
      </div>
    </ModelCard>
  );
}
