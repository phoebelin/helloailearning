/**
 * The lesson library. Lessons run as cards on the canvas (`/canvas?lesson=<id>`);
 * the old `/lessons/<route>` URLs redirect there. Completion ids are unchanged so
 * saved progress and gating keep working.
 */

export const LESSON_IDS = ['zhorai', 'mori', 'pippy', 'coda'] as const;
export type LessonId = (typeof LESSON_IDS)[number];

export interface LessonInfo {
  id: LessonId;
  /** Legacy route slug (`/lessons/<route>`), kept for redirects. */
  route: string;
  /** Completion id in lib/utils/activity-tracking. */
  completionId: string;
  /** Canvas card title. */
  title: string;
  subtitle: string;
  imageSrc: string;
}

export const LESSONS: Record<LessonId, LessonInfo> = {
  zhorai: {
    id: 'zhorai',
    route: 'how-machines-learn',
    completionId: 'how-machines-learn',
    title: 'Teach Zhorai',
    subtitle: 'How machines learn',
    imageSrc: '/images/zhorai-course.png',
  },
  mori: {
    id: 'mori',
    route: 'how-machines-use-patterns',
    completionId: 'find-the-secret-rule',
    title: 'Find the Secret Rule',
    subtitle: 'How machines use patterns',
    imageSrc: '/images/mori-course.png',
  },
  pippy: {
    id: 'pippy',
    route: 'how-machines-update-understanding',
    completionId: 'update-understanding-pippy',
    title: 'Help Pippy',
    subtitle: 'How machines update their understanding',
    imageSrc: '/images/pippy.png',
  },
  coda: {
    id: 'coda',
    route: 'how-machines-chase-goals',
    completionId: 'how-machines-chase-goals',
    title: 'Guide Coda',
    subtitle: 'How machines chase goals',
    imageSrc: '/images/coda.png',
  },
};

export const isLessonId = (v: unknown): v is LessonId =>
  typeof v === 'string' && (LESSON_IDS as readonly string[]).includes(v);

/** Where the library sends a learner to take a lesson. */
export const lessonCanvasHref = (id: LessonId) => `/canvas?lesson=${id}`;
