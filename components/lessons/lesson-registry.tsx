'use client';

/**
 * Lesson id → component. Loaded lazily and client-only: lessons pull in heavy
 * code (Zhorai's on-device ML), so it is only fetched when a card is opened.
 */

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { LessonId } from '@/lib/data/lessons';

const loading = () => <div className="flex h-full items-center justify-center text-fg-muted">Loading lesson…</div>;

export const LESSON_COMPONENTS: Record<LessonId, ComponentType> = {
  zhorai: dynamic(() => import('./zhorai-lesson').then((m) => m.ZhoraiLesson), { ssr: false, loading }),
  mori: dynamic(() => import('./mori-lesson').then((m) => m.MoriLesson), { ssr: false, loading }),
  pippy: dynamic(() => import('./pippy-lesson').then((m) => m.PippyLesson), { ssr: false, loading }),
  coda: dynamic(() => import('./coda-lesson').then((m) => m.CodaLesson), { ssr: false, loading }),
};
