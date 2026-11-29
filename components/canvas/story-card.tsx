'use client';

/**
 * "Create a story" card: a picture book written one page at a time.
 *   input → writing page 1 → a single book page with Previous / Next.
 * Next past the last written page asks the AI for ONE new page on the spot,
 * so the story is never generated all at once. Any page can be edited, and the
 * next page the AI writes follows the edited words.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Text, Heading } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { ChevronLeft, Pencil, X } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';
import { STORY_COPY, ZHORAI_IMAGE } from '@/lib/data/canvas-content';
import { splitIntoTokens } from '@/lib/canvas/token-reveal';
import type { StoryCard as StoryCardModel, StoryPage } from '@/types/canvas';

/** ms per token: about the pace of a live chat model. */
const TOKEN_MS = 45;

function CardShell({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} className="flex flex-col gap-4 rounded-2xl border border-hairline bg-white p-5 shadow-md">
      {children}
    </div>
  );
}

function CardHeader({ title, onRemove }: { title: string; onRemove: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Heading level={3}>{title}</Heading>
      <IconButton
        icon={<X size={16} />}
        label={`Remove ${title}`}
        tooltip="Remove card"
        variant="ghost"
        size="sm"
        onClick={onRemove}
      />
    </div>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <div role="alert" data-testid="story-error" className="flex items-start gap-3 rounded-xl bg-caution-muted p-3">
      <img src={ZHORAI_IMAGE} alt="" className="h-8 w-8 object-contain" />
      <Text type="body" size="sm">{message}</Text>
    </div>
  );
}

/** Zhorai at the desk while a page is being written. */
function WritingPage({ label }: { label: string }) {
  return (
    <div
      data-testid="story-writing"
      className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl bg-brand-muted p-6 text-center"
    >
      <img src={ZHORAI_IMAGE} alt="" className="h-14 w-14 object-contain canvas-zhorai-bob" />
      <Text type="body" size="sm" aria-live="polite">{label}</Text>
    </div>
  );
}

/**
 * Types a freshly written page out token by token, like a live LLM, using the
 * model's real tokens. Click to show it all at once. Reduced motion: instant.
 */
function TypingText({ page, onDone }: { page: StoryPage; onDone: () => void }) {
  const chunks = useMemo(() => splitIntoTokens(page.text, page.logprobs), [page.text, page.logprobs]);
  const [count, setCount] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      doneRef.current();
      return;
    }
    const t = setInterval(() => setCount((n) => n + 1), TOKEN_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (count >= chunks.length) doneRef.current();
  }, [count, chunks.length]);

  return (
    <span
      data-testid="story-typing"
      data-no-drag
      role="button"
      tabIndex={0}
      title="Show the whole page"
      onClick={() => doneRef.current()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && doneRef.current()}
      className="cursor-text"
    >
      {/* Screen readers get the finished page once, not every token. */}
      <span aria-hidden>{chunks.slice(0, count).join('')}</span>
      <span className="canvas-caret" aria-hidden>|</span>
      <span className="sr-only">{page.text}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Input (no pages yet)
// ---------------------------------------------------------------------------

function StoryInput({ card }: { card: StoryCardModel }) {
  const { updateStoryPrompt, writeNextStoryPage, removeCard } = useCanvas();
  const { prompt, error } = card.data;

  return (
    <CardShell testId="story-input-card">
      <CardHeader title={card.title} onRemove={() => removeCard(card.id)} />
      <TextArea
        label={STORY_COPY.promptLabel}
        value={prompt}
        placeholder={STORY_COPY.promptPlaceholder}
        maxLength={STORY_COPY.maxPromptChars}
        rows={3}
        onChange={(v) => updateStoryPrompt(card.id, v.slice(0, STORY_COPY.maxPromptChars))}
      />
      {error && <ErrorNote message={error} />}
      <Button
        label={error ? STORY_COPY.retry : STORY_COPY.cta}
        variant="primary"
        isDisabled={!prompt.trim()}
        onClick={() => void writeNextStoryPage(card.id)}
      />
    </CardShell>
  );
}

// ---------------------------------------------------------------------------
// Book (one page at a time)
// ---------------------------------------------------------------------------

function StoryBook({
  card,
  typingId,
  setTypingId,
}: {
  card: StoryCardModel;
  typingId: string | null;
  setTypingId: (id: string | null) => void;
}) {
  const { turnStoryPage, editStoryPage, writeNextStoryPage, removeCard } = useCanvas();
  const { pages, pageIndex, status, error } = card.data;
  const [draft, setDraft] = useState<string | null>(null);

  const isWriting = status === 'writing';
  // While a new page is being written, the book shows that blank page being filled.
  const showingNewPage = isWriting && pageIndex === pages.length - 1;
  const page = pages[pageIndex];
  const isEditing = draft !== null && !isWriting;
  const isTyping = !!page && typingId === page.id && !isWriting;
  const isAtEnd = pageIndex === pages.length - 1 && !!page?.isLastPage;
  const pageNumber = showingNewPage ? pages.length + 1 : pageIndex + 1;

  const startEdit = () => setDraft(page.text);
  const cancelEdit = () => setDraft(null);
  const saveEdit = () => {
    if (draft !== null && draft.trim()) editStoryPage(card.id, pageIndex, draft);
    setDraft(null);
  };
  const turn = (delta: 1 | -1) => {
    setDraft(null);
    setTypingId(null);
    turnStoryPage(card.id, delta);
  };

  return (
    <CardShell testId="story-book-card">
      <CardHeader title={card.title} onRemove={() => removeCard(card.id)} />

      {showingNewPage ? (
        <WritingPage label={STORY_COPY.writingNext} />
      ) : isEditing ? (
        <div className="flex flex-col gap-3" data-testid="story-editor">
          <TextArea
            label={STORY_COPY.editLabel}
            description={pageIndex < pages.length - 1 ? undefined : STORY_COPY.editNote}
            value={draft}
            maxLength={STORY_COPY.maxPageChars}
            rows={6}
            onChange={(v) => setDraft(v.slice(0, STORY_COPY.maxPageChars))}
          />
          <div className="flex justify-end gap-2">
            <Button label={STORY_COPY.cancel} variant="ghost" size="sm" onClick={cancelEdit} />
            <Button label={STORY_COPY.save} variant="primary" size="sm" isDisabled={!draft.trim()} onClick={saveEdit} />
          </div>
        </div>
      ) : (
        <article
          data-testid="story-page"
          aria-label={STORY_COPY.pageLabel(pageNumber)}
          className="relative flex min-h-56 flex-col justify-center rounded-xl border border-hairline bg-fill px-6 py-8"
        >
          <p data-canvas-scroll className="whitespace-pre-line font-serif text-xl leading-relaxed text-fg" data-testid="story-page-text">
            {isTyping ? <TypingText page={page} onDone={() => setTypingId(null)} /> : page.text}
          </p>
          {isAtEnd && !isTyping && (
            <p className="mt-6 text-center font-serif text-lg italic text-fg-muted" data-testid="story-the-end">
              {STORY_COPY.theEnd}
            </p>
          )}
          <div className={`absolute right-2 top-2 flex items-center gap-1 ${isTyping ? 'invisible' : ''}`}>
            {page.source === 'edited' && <Badge variant="purple" label={STORY_COPY.editedBadge} />}
            <IconButton
              icon={<Pencil size={16} />}
              label={STORY_COPY.edit}
              tooltip={STORY_COPY.edit}
              variant="ghost"
              size="sm"
              isDisabled={isWriting}
              onClick={startEdit}
            />
          </div>
        </article>
      )}

      {error && !isWriting && (
        <div className="flex flex-col gap-2">
          <ErrorNote message={error} />
          <Button label={STORY_COPY.retry} size="sm" onClick={() => void writeNextStoryPage(card.id)} />
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <IconButton
          icon={<ChevronLeft size={18} />}
          label={STORY_COPY.prev}
          tooltip={STORY_COPY.prev}
          variant="secondary"
          isDisabled={isWriting || pageIndex === 0}
          onClick={() => turn(-1)}
        />
        <Text type="supporting" color="secondary" data-testid="story-page-number">
          {STORY_COPY.pageLabel(pageNumber)}
        </Text>
        <Button
          label={STORY_COPY.next}
          variant="primary"
          isLoading={isWriting}
          isDisabled={isAtEnd || isEditing || isTyping}
          onClick={() => turn(1)}
        />
      </div>
    </CardShell>
  );
}

export function StoryCardView({ card }: { card: StoryCardModel }) {
  const { pages, status } = card.data;

  // Pages already on the card when it first renders (e.g. after a reload) show
  // in full; only pages written from now on are typed out. Lives here, not in
  // StoryBook, because StoryBook first mounts in the same render as page 1.
  const seenRef = useRef<Set<string> | null>(null);
  if (seenRef.current === null) seenRef.current = new Set(pages.map((p) => p.id));
  const [typingId, setTypingId] = useState<string | null>(null);
  const newestId = pages[pages.length - 1]?.id;
  useEffect(() => {
    if (newestId && !seenRef.current!.has(newestId)) {
      seenRef.current!.add(newestId);
      setTypingId(newestId);
    }
  }, [newestId]);

  if (pages.length === 0) {
    if (status === 'writing') {
      return (
        <CardShell testId="story-book-card">
          <Heading level={3}>{card.title}</Heading>
          <WritingPage label={STORY_COPY.writingFirst} />
        </CardShell>
      );
    }
    return <StoryInput card={card} />;
  }
  // A page not yet marked seen is typed from its very first render (no flash of the full text).
  const isUnseen = !!newestId && !seenRef.current.has(newestId);
  return <StoryBook card={card} typingId={isUnseen ? newestId! : typingId} setTypingId={setTypingId} />;
}
