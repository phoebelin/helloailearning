/**
 * Legacy route. The Zhorai activity now runs as a canvas card (/canvas?lesson=zhorai)
 * (see app/lessons/how-machines-learn/page.tsx). This redirect preserves any
 * old links or bookmarks that still point here.
 */
import { redirect } from 'next/navigation';

export default function TestActivityStepsRedirect() {
  redirect('/canvas?lesson=zhorai');
}
