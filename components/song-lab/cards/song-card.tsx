'use client';

import React, { useState } from 'react';
import { ModelCard } from '../model-card';
import { LabButton } from '../lab-button';
import { usePlayback } from '../use-playback';
import { useSongLab } from '@/lib/context/song-lab-context';
import { lyricWords } from '@/lib/song-lab/lyrics-model';
import { renderSong, SONG_SECONDS } from '@/lib/song-lab/synth';
import { stopAudio } from '@/lib/song-lab/audio-player';
import { SONG_COPY } from '@/lib/data/song-lab-copy';

export function SongCard() {
  const { tokens, codes, notes, spec, seed } = useSongLab();
  const words = lyricWords(tokens);
  const [playing, setPlaying] = useState(false);
  const [word, setWord] = useState(-1);
  const [progress, setProgress] = useState(0);
  const playback = usePlayback();

  const stop = () => {
    stopAudio();
    setPlaying(false);
    setWord(-1);
    setProgress(0);
  };

  const play = () => {
    setPlaying(true);
    playback(
      renderSong(codes, spec, seed),
      SONG_SECONDS,
      (t) => {
        // One word per note: the latest note that has started picks the word.
        let i = -1;
        notes.forEach((n, j) => {
          if (t >= n.start) i = j;
        });
        setWord(words.length && i >= 0 ? i % words.length : -1);
        setProgress(Math.min(1, t / SONG_SECONDS));
      },
      () => {
        setPlaying(false);
        setWord(-1);
        setProgress(0);
      }
    );
  };

  return (
    <ModelCard id="song">
      <p className="sl-lyric" data-testid="sl-karaoke">
        {words.length ? (
          words.map((w, i) => (
            <React.Fragment key={i}>
              {i > 0 && ' '}
              <span className={`sl-w${i === word ? ' sl-on' : ''}`}>{w}</span>
            </React.Fragment>
          ))
        ) : (
          <span className="sl-simp">{SONG_COPY.noLyrics}</span>
        )}
      </p>
      <div className="sl-fig sl-progress" role="progressbar" aria-label={SONG_COPY.progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <span style={{ position: 'absolute', inset: 0, width: `${progress * 100}%`, background: 'var(--sl-brand)' }} />
      </div>
      <div className="sl-row">
        <LabButton main onClick={playing ? stop : play} data-testid="sl-play-song" data-playing={playing || undefined}>
          {playing ? SONG_COPY.stop : SONG_COPY.play}
        </LabButton>
      </div>
    </ModelCard>
  );
}
