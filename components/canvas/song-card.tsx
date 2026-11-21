'use client';

/**
 * "Create a song" card (PRD 0005 §5). One card that moves through:
 *   input → generating (lyrics stage, music stage) → ready (stacked song card)
 * and falls back to an editable input with a friendly error on failure.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text, Heading } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Check, Lightbulb, Music2, Pause, Play, Shuffle, X } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';
import { getAudio } from '@/lib/canvas/audio-store';
import { SONG_CARD_COPY, SONG_INPUT_COPY, SONG_PROGRESS, ZHORAI_IMAGE } from '@/lib/data/canvas-content';
import type { SongCard as SongCardModel, SongInputMode, SongRecord, SongStage } from '@/types/canvas';

function CardShell({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} className="flex flex-col gap-4 rounded-2xl border border-hairline bg-white p-5 shadow-md">
      {children}
    </div>
  );
}

function CardHeader({ title, onRemove }: { title: string; onRemove?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Heading level={3}>{title}</Heading>
      {onRemove && (
        <IconButton
          icon={<X size={16} />}
          label={`Remove ${title}`}
          tooltip="Remove card"
          variant="ghost"
          size="sm"
          onClick={onRemove}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function SongInput({ card }: { card: SongCardModel }) {
  const { updateSongInput, generateSong, removeCard } = useCanvas();
  const { inputMode, prompt, lyricsInput, styleInput, error } = card.data;
  const value = inputMode === 'prompt' ? prompt : lyricsInput;
  const canCreate = value.trim().length > 0;

  return (
    <CardShell testId="song-input-card">
      <CardHeader title={card.title} onRemove={() => removeCard(card.id)} />
      <ToggleButtonGroup
        label="How do you want to start?"
        type="single"
        size="sm"
        value={inputMode}
        onChange={(v) => v && updateSongInput(card.id, { inputMode: v as SongInputMode })}
      >
        <ToggleButton value="prompt" label={SONG_INPUT_COPY.modePrompt} />
        <ToggleButton value="lyrics" label={SONG_INPUT_COPY.modeLyrics} />
      </ToggleButtonGroup>

      {inputMode === 'prompt' ? (
        <TextArea
          label={SONG_INPUT_COPY.promptLabel}
          value={prompt}
          placeholder={SONG_INPUT_COPY.promptPlaceholder}
          maxLength={SONG_INPUT_COPY.maxPromptChars}
          rows={3}
          onChange={(v) => updateSongInput(card.id, { prompt: v })}
        />
      ) : (
        <>
          <TextArea
            label={SONG_INPUT_COPY.lyricsLabel}
            value={lyricsInput}
            placeholder={SONG_INPUT_COPY.lyricsPlaceholder}
            maxLength={SONG_INPUT_COPY.maxLyricsChars}
            rows={7}
            onChange={(v) => updateSongInput(card.id, { lyricsInput: v })}
          />
          <TextInput
            label={SONG_INPUT_COPY.styleLabel}
            value={styleInput}
            placeholder={SONG_INPUT_COPY.stylePlaceholder}
            isOptional
            onChange={(v: string) =>
              updateSongInput(card.id, { styleInput: v.slice(0, SONG_INPUT_COPY.maxStyleChars) })
            }
          />
        </>
      )}

      {error && (
        <div role="alert" data-testid="song-error" className="flex items-start gap-3 rounded-xl bg-caution-muted p-3">
          <img src={ZHORAI_IMAGE} alt="" className="h-8 w-8 object-contain" />
          <Text type="body" size="sm">{error}</Text>
        </div>
      )}

      <Button
        label={error ? SONG_INPUT_COPY.retry : SONG_INPUT_COPY.cta}
        variant="primary"
        isDisabled={!canCreate}
        onClick={() => void generateSong(card.id)}
      />
    </CardShell>
  );
}

// ---------------------------------------------------------------------------
// Generating
// ---------------------------------------------------------------------------

function StageRow({ label, state, note }: { label: string; state: 'done' | 'active' | 'todo' | 'skipped'; note?: string }) {
  return (
    <div className="flex items-center gap-3" data-stage-state={state}>
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          state === 'done' || state === 'skipped'
            ? 'bg-brand text-white'
            : state === 'active'
              ? 'border-2 border-brand text-brand canvas-pulse'
              : 'border border-hairline text-fg-muted'
        }`}
      >
        {state === 'done' || state === 'skipped' ? <Check size={14} /> : null}
      </span>
      <Text type="body" size="sm" color={state === 'todo' ? 'secondary' : undefined}>
        {label}
      </Text>
      {note && <Badge variant="purple" label={note} />}
    </div>
  );
}

function SongGenerating({ card }: { card: SongCardModel }) {
  const stage: SongStage = card.data.stage ?? 'lyrics';
  const [lineIdx, setLineIdx] = useState(0);
  const lines = SONG_PROGRESS[stage].lines;

  useEffect(() => {
    setLineIdx(0);
    const t = setInterval(() => setLineIdx((i) => Math.min(i + 1, lines.length - 1)), 6000);
    return () => clearInterval(t);
  }, [stage, lines.length]);

  const lyricsState = card.data.skippedLyrics ? 'skipped' : stage === 'lyrics' ? 'active' : 'done';

  return (
    <CardShell testId="song-generating-card">
      <CardHeader title={card.title} />
      <div className="flex flex-col gap-3">
        <StageRow
          label={SONG_PROGRESS.lyrics.title}
          state={lyricsState}
          note={card.data.skippedLyrics ? SONG_CARD_COPY.skippedLyrics : undefined}
        />
        <StageRow label={SONG_PROGRESS.music.title} state={stage === 'music' ? 'active' : 'todo'} />
      </div>
      <ProgressBar label="Making your song" isLabelHidden isIndeterminate />
      <div className="flex items-start gap-3 rounded-xl bg-brand-muted p-3">
        <img src={ZHORAI_IMAGE} alt="" className="h-10 w-10 object-contain canvas-zhorai-bob" />
        <Text type="body" size="sm" aria-live="polite">{lines[lineIdx]}</Text>
      </div>
    </CardShell>
  );
}

// ---------------------------------------------------------------------------
// Ready
// ---------------------------------------------------------------------------

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function PlayBar({ song }: { song: SongRecord }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(song.durationSec ?? 0);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    getAudio(song.audioKey).then((blob) => {
      if (cancelled) return;
      if (!blob) {
        setMissing(true);
        return;
      }
      url = URL.createObjectURL(blob);
      setSrc(url);
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [song.audioKey]);

  if (missing) {
    return <Text type="supporting" color="secondary">This song’s audio isn’t saved in this browser anymore.</Text>;
  }

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  };

  return (
    <div className="flex items-center gap-3" data-testid="song-playbar">
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        />
      )}
      <IconButton
        icon={isPlaying ? <Pause size={18} /> : <Play size={18} />}
        label={isPlaying ? 'Pause song' : 'Play song'}
        variant="primary"
        isDisabled={!src}
        onClick={toggle}
      />
      <input
        type="range"
        aria-label="Song position"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(time, duration || 0)}
        onChange={(e) => {
          const a = audioRef.current;
          const t = Number(e.target.value);
          if (a) a.currentTime = t;
          setTime(t);
        }}
        className="canvas-scrubber flex-1"
        style={{ ['--progress' as string]: `${duration ? (time / duration) * 100 : 0}%` }}
      />
      <span className="w-20 text-right text-xs tabular-nums text-fg-muted">
        {formatTime(time)} / {formatTime(duration)}
      </span>
    </div>
  );
}

function SongReady({ card }: { card: SongCardModel }) {
  const { removeCard } = useCanvas();
  const song = card.data.song!;
  const [soon, setSoon] = useState<'remix' | 'open' | null>(null);
  const preview = song.lyrics
    .split('\n')
    .filter((l) => l.trim() && !/^\[.*\]$/.test(l.trim()))
    .slice(0, 4);

  const showSoon = (which: 'remix' | 'open') => setSoon((cur) => (cur === which ? null : which));

  return (
    <div className="relative" data-testid="song-ready-card">
      {/* The stack: offset layers hint there's something underneath to open. */}
      <div aria-hidden className="absolute inset-0 translate-x-5 translate-y-5 rotate-2 rounded-2xl border border-hairline-strong bg-brand-muted shadow-sm" />
      <div aria-hidden className="absolute inset-0 translate-x-2.5 translate-y-2.5 rotate-1 rounded-2xl border border-hairline-strong bg-white shadow-sm" />

      <div className="relative">
        <CardShell>
          <CardHeader title={song.title} onRemove={() => removeCard(card.id)} />
          <div className="flex items-center justify-center rounded-xl bg-brand-muted py-6 text-brand">
            <Music2 size={56} strokeWidth={1.5} aria-hidden className="canvas-note-float" />
          </div>
          <div data-canvas-scroll className="flex max-h-28 flex-col gap-0.5 overflow-y-auto" data-testid="song-lyrics-preview">
            {preview.map((line, i) => (
              <Text key={i} type="body" size="sm" color="secondary">{line}</Text>
            ))}
          </div>
          <PlayBar song={song} />
          {soon && (
            <div role="status" data-testid="song-coming-soon" className="rounded-xl bg-fill p-3">
              <Text type="body" size="sm">{soon === 'remix' ? SONG_CARD_COPY.remixSoon : SONG_CARD_COPY.openUpSoon}</Text>
            </div>
          )}
        </CardShell>
      </div>

      {/* Icon buttons beside the card. */}
      <div className="absolute -right-16 top-4 flex flex-col gap-2">
        <IconButton
          icon={<Shuffle size={18} />}
          label={SONG_CARD_COPY.remix}
          tooltip={`${SONG_CARD_COPY.remix} (coming soon)`}
          variant="secondary"
          onClick={() => showSoon('remix')}
        />
        <IconButton
          icon={<Lightbulb size={18} />}
          label={SONG_CARD_COPY.openUp}
          tooltip={`${SONG_CARD_COPY.openUp} (coming soon)`}
          variant="secondary"
          onClick={() => showSoon('open')}
        />
      </div>
    </div>
  );
}

export function SongCardView({ card }: { card: SongCardModel }) {
  switch (card.data.status) {
    case 'generating':
      return <SongGenerating card={card} />;
    case 'ready':
      return card.data.song ? <SongReady card={card} /> : <SongInput card={card} />;
    default:
      return <SongInput card={card} />;
  }
}
