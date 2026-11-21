'use client';

/**
 * Lessons render inside a canvas card, not a full browser window. LessonHost is
 * the card body that every lesson mounts into:
 *
 *  - It is a CSS size container (`container-type: size`), so lesson layouts size
 *    themselves to the card: `100cqh` instead of `100vh`/`min-h-screen`, and
 *    `@min-[768px]:` container variants instead of `md:` viewport breakpoints.
 *  - `contain: layout paint` makes it the containing block for `position: fixed`
 *    descendants, so lesson overlays (dialogs, celebrations) stay inside the card.
 *  - It provides `exit()` (close the card) and the card's pixel size for the few
 *    places that measure in JS.
 */

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

interface LessonHostValue {
  /** Leave the lesson (closes the canvas card). */
  exit: () => void;
  /** Current card body size in px (0 until measured). */
  width: number;
  height: number;
}

const LessonHostContext = createContext<LessonHostValue>({ exit: () => {}, width: 0, height: 0 });

export const useLessonHost = () => useContext(LessonHostContext);

export function LessonHost({ onExit, children }: { onExit: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <LessonHostContext.Provider value={{ exit: onExit, ...size }}>
      <div
        ref={ref}
        data-testid="lesson-host"
        className="relative min-h-0 flex-1 overflow-hidden bg-white"
        style={{ containerType: 'size', contain: 'layout paint size style' }}
      >
        {children}
      </div>
    </LessonHostContext.Provider>
  );
}
