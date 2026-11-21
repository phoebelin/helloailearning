import { redirect } from 'next/navigation';

/** Lessons now run as cards on the canvas; keep old links working. */
export default function LessonRedirect() {
  redirect('/canvas?lesson=zhorai');
}
