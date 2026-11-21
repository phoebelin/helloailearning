'use client';

/**
 * Lesson card. Clicking expands it into a large in-canvas card (~80% of the
 * viewport, canvas still visible around it) that renders the lesson directly.
 * Lessons lay themselves out against the card's size (see LessonHost).
 * Progress comes from activity-tracking.
 */

import React, { useEffect, useState } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Maximize2, X } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';
import { isActivityCompleted } from '@/lib/utils/activity-tracking';
import { LESSONS } from '@/lib/data/lessons';
import { LessonHost } from '@/components/lessons/lesson-host';
import { LESSON_COMPONENTS } from '@/components/lessons/lesson-registry';
import type { LessonCard as LessonCardModel } from '@/types/canvas';

/** Re-reads completion when the lesson (in the iframe or another tab) finishes. */
function useLessonCompleted(completionId: string, onComplete?: () => void) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let prev = isActivityCompleted(completionId);
    setDone(prev);
    const refresh = () => {
      const now = isActivityCompleted(completionId);
      if (now && !prev) onComplete?.();
      prev = now;
      setDone(now);
    };
    // `storage` fires here when the same-origin iframe writes localStorage.
    window.addEventListener('storage', refresh);
    window.addEventListener('activity-completed', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('activity-completed', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [completionId, onComplete]);
  return done;
}

export function LessonCardView({ card }: { card: LessonCardModel }) {
  const { expandCard, removeCard, postZhorai } = useCanvas();
  const lesson = LESSONS[card.lessonId];
  const done = useLessonCompleted(
    lesson.completionId,
    React.useCallback(() => {
      if (card.lessonId === 'zhorai') postZhorai('lesson-completed');
    }, [card.lessonId, postZhorai])
  );

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid="lesson-card"
      data-lesson={card.lessonId}
      onClick={() => expandCard(card.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          expandCard(card.id);
        }
      }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-md transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center bg-fill">
        <img src={lesson.imageSrc} alt="" className="max-h-[80%] max-w-[80%] object-contain" draggable={false} />
        <span className="absolute right-3 top-3 rounded-lg bg-white/90 p-1.5 opacity-0 shadow transition-opacity group-hover:opacity-100">
          <Maximize2 size={16} aria-hidden />
        </span>
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <Heading level={3}>{lesson.title}</Heading>
          <span data-no-drag onClick={(e) => e.stopPropagation()}>
            <IconButton
              icon={<X size={16} />}
              label={`Remove ${lesson.title}`}
              tooltip="Remove card"
              variant="ghost"
              size="sm"
              onClick={() => removeCard(card.id)}
            />
          </span>
        </div>
        <Text type="supporting" color="secondary">{lesson.subtitle}</Text>
        <div data-testid="lesson-progress">
          {done ? <Badge variant="success" label="Completed" /> : <Text type="supporting">Not finished yet · click to open</Text>}
        </div>
      </div>
    </div>
  );
}

/** The expanded large card. Rendered outside the transformed layer so it stays put while the canvas shows around it. */
export function ExpandedLesson({ card }: { card: LessonCardModel }) {
  const { collapseCard } = useCanvas();
  const lesson = LESSONS[card.lessonId];
  const Lesson = LESSON_COMPONENTS[card.lessonId];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && collapseCard();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [collapseCard]);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center" data-testid="expanded-lesson">
      {/* light scrim — canvas stays visible around the card */}
      <div className="absolute inset-0 bg-black/10" onClick={collapseCard} aria-hidden />
      <div
        role="dialog"
        aria-label={lesson.title}
        className="canvas-expand relative flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-2xl"
        style={{ width: '80vw', height: '80vh' }}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <Heading level={3}>{lesson.title}</Heading>
          <IconButton icon={<X size={18} />} label="Close lesson" tooltip="Close" variant="ghost" onClick={collapseCard} />
        </div>
        <LessonHost onExit={collapseCard}>
          <Lesson />
        </LessonHost>
      </div>
    </div>
  );
}
