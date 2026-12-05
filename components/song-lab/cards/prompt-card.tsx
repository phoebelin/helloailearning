'use client';

import React from 'react';
import { ModelCard } from '../model-card';
import { useSongLab } from '@/lib/context/song-lab-context';
import { EXAMPLE_PROMPTS, TOPICS } from '@/lib/data/song-lab-data';
import { PROMPT_COPY } from '@/lib/data/song-lab-copy';

export function PromptCard() {
  const { prompt, setPrompt, intent } = useSongLab();
  const parts: [string, string][] = [[PROMPT_COPY.lyricsAbout, TOPICS[intent.topic].label]];
  if (intent.speed) parts.push([PROMPT_COPY.speed, intent.speed]);
  if (intent.mood) parts.push([PROMPT_COPY.mood, intent.mood]);
  if (intent.instrument) parts.push([PROMPT_COPY.instrument, intent.instrument]);

  return (
    <ModelCard id="prompt">
      <label htmlFor="sl-prompt" className="sl-simp">{PROMPT_COPY.label}</label>
      <textarea
        id="sl-prompt"
        className="sl-textarea"
        value={prompt}
        maxLength={200}
        onChange={(e) => setPrompt(e.target.value)}
        data-testid="sl-prompt"
      />
      <div className="sl-exs" role="group" aria-label={PROMPT_COPY.examplesLabel}>
        {EXAMPLE_PROMPTS.map((p) => (
          <button key={p} type="button" className="sl-chip" onClick={() => setPrompt(p, { immediate: true })}>
            {p}
          </button>
        ))}
      </div>
      <div className="sl-noticed" aria-live="polite" data-testid="sl-noticed">
        {PROMPT_COPY.pickedUp}{' '}
        {parts.map(([k, v], i) => (
          <React.Fragment key={k}>
            {i > 0 && ' · '}
            <b>{k}</b> {v}
          </React.Fragment>
        ))}
      </div>
    </ModelCard>
  );
}
