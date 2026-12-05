'use client';

import React, { useState } from 'react';
import { ModelCard } from '../model-card';
import { usePlayback } from '../use-playback';
import { EXAMPLE_SONGS } from '@/lib/data/song-lab-data';
import { exampleSongAudio, exampleSongSeconds } from '@/lib/song-lab/synth';
import { stopAudio } from '@/lib/song-lab/audio-player';
import type { CoverArt } from '@/types/song-lab';

function Cover({ art }: { art: CoverArt }) {
  switch (art) {
    case 'sun':
      return (
        <>
          <rect width="72" height="72" fill="#ffb347" />
          <circle cx="52" cy="22" r="11" fill="#fff3c4" />
          <path d="M0 72L28 40L72 72Z" fill="#c4572a" />
          <path d="M30 72L36 44L42 72Z" fill="#fff3c4" />
        </>
      );
    case 'moon':
      return (
        <>
          <rect width="72" height="72" fill="#2d3a6b" />
          <circle cx="46" cy="28" r="14" fill="#fff3c4" />
          <circle cx="52" cy="23" r="12" fill="#2d3a6b" />
          {[[16, 18, 2], [24, 44, 1.6], [58, 54, 2], [12, 58, 1.4]].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#fff" />
          ))}
        </>
      );
    case 'bars':
      return (
        <>
          <rect width="72" height="72" fill="#ff5a8a" />
          {[10, 30, 20, 44, 26, 38].map((h, i) => (
            <rect key={i} x={6 + i * 11} y={66 - h} width="8" height={h} rx="2" fill="#1b1a1f" />
          ))}
        </>
      );
    case 'rain':
      return (
        <>
          <rect width="72" height="72" fill="#5f7b8c" />
          <path d="M8 30q8-14 20-6q10-12 24 0q12 0 12 10H8z" fill="#d6e2e8" />
          {[14, 26, 38, 50, 20, 44].map((x, i) => (
            <path key={i} d={`M${x} ${44 + (i % 2) * 8}l-4 10`} stroke="#d6e2e8" strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </>
      );
  }
}

export function ExamplesCard() {
  const [playing, setPlaying] = useState(-1);
  const [line, setLine] = useState(-1);
  const playback = usePlayback();

  const toggle = (i: number) => {
    if (playing === i) {
      stopAudio();
      setPlaying(-1);
      setLine(-1);
      return;
    }
    const s = EXAMPLE_SONGS[i];
    const dur = exampleSongSeconds(s);
    setPlaying(i);
    playback(
      exampleSongAudio(s),
      dur,
      (t) => setLine(t < dur / 2 ? 0 : 1),
      () => {
        setPlaying((cur) => (cur === i ? -1 : cur));
        setLine(-1);
      }
    );
  };

  return (
    <ModelCard id="examples">
      <div className="sl-songs">
        {EXAMPLE_SONGS.map((s, i) => (
          <div className="sl-song" key={s.title}>
            <button type="button" className="sl-cover" onClick={() => toggle(i)} aria-label={`${playing === i ? 'Stop' : 'Play'} ${s.title}`} aria-pressed={playing === i}>
              <svg viewBox="0 0 72 72" aria-hidden="true"><Cover art={s.art} /></svg>
              <span className="sl-pl" aria-hidden="true">{playing === i ? '■' : '▶'}</span>
            </button>
            <div>
              <b>{s.title}</b>
              <small>{s.description}</small>
              <div className="sl-ly">
                {s.lyrics.map((l, j) => (
                  <React.Fragment key={j}>
                    {j > 0 && <br />}
                    <span className={playing === i && line === j ? 'sl-on' : undefined}>{l}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ModelCard>
  );
}
