'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { MindmapVisualization, MindmapVisualizationMobile } from '@/components/activity/mindmap-visualization';
import { FEATURE_ROWS, ZHORAI_SCREEN } from '@/lib/data/landing-content';
import { FeatureRow } from './feature-row';

const MAP_HEIGHT = 320;
/** Below this the radial map gets cramped, so use the activity's own mobile grid. */
const MIN_RADIAL_WIDTH = 400;

/**
 * 02 · Learn how AI works: the real Zhorai "teach me" screen with a few
 * sentences recorded. "Show Zhorai's brain" opens the mind map underneath and
 * scrolls to it inside the browser window, so the row keeps its height.
 */
export function LearnRow() {
  const s = ZHORAI_SCREEN;
  const screen = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // Scrolls the demo's own window only, never the page.
  const scrollToBrain = useCallback((brain: HTMLElement) => {
    const el = screen.current;
    if (!el) return;
    const top = el.scrollTop + brain.getBoundingClientRect().top - el.getBoundingClientRect().top - 16;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  return (
    <FeatureRow {...FEATURE_ROWS.learn} reverse demoBodyClassName="p-0 sm:p-0">
      <div
        ref={screen}
        data-testid="zhorai-screen"
        className="flex h-[512px] flex-col gap-5 overflow-y-auto p-4 text-[15px] text-black sm:h-[420px] sm:p-6"
      >
        <p className="m-0 leading-7">{s.prompt}</p>

        <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-black p-4 sm:p-5">
          <p className="m-0 leading-7">{s.learnedTitle}</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="zhorai-sentences">
            {s.sentences.map((line) => (
              <li
                key={line}
                className="px-3 py-1 font-semibold leading-7 underline decoration-fg-subtle decoration-dotted underline-offset-4"
              >
                {line}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            {/* Recording isn't part of the demo; shown for the look only. */}
            <span aria-hidden="true" className="inline-flex h-11 items-center gap-2 rounded-xl bg-lp-ink px-5 text-sm font-semibold text-white">
              <Mic className="h-5 w-5" />
              {s.speakButton}
            </span>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="lp-btn lp-btn-quiet lp-press !rounded-xl px-5 !text-sm !font-semibold"
            >
              {open ? s.hideBrain : s.showBrain}
            </button>
          </div>
        </div>

        {open && <ZhoraiBrain onReady={scrollToBrain} />}
      </div>
    </FeatureRow>
  );
}

/** The activity's own mind map; `onReady` fires once it is laid out at full height. */
function ZhoraiBrain({ onReady }: { onReady: (el: HTMLElement) => void }) {
  const s = ZHORAI_SCREEN;
  const root = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const [mapWidth, setMapWidth] = useState(0);
  const measured = mapWidth > 0;

  // The mind map lays itself out for a fixed width, so measure its box.
  useEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setMapWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (measured && root.current) onReady(root.current);
  }, [measured, onReady]);

  return (
    <div ref={root} className="flex shrink-0 flex-col gap-3" data-testid="zhorai-mind">
      <p className="m-0 leading-6">{s.brainIntro}</p>
      <div className="flex items-start gap-4">
        <div ref={mapBox} className="min-w-0 flex-1 rounded-lg border border-hairline bg-white px-3 max-sm:py-3">
          {measured &&
            (mapWidth >= MIN_RADIAL_WIDTH ? (
              <MindmapVisualization data={s.mindmap} width={mapWidth} height={MAP_HEIGHT} animated={false} />
            ) : (
              <MindmapVisualizationMobile data={s.mindmap} />
            ))}
        </div>
        <img src="/images/zhorai.png" alt="Zhorai" className="lp-hoverbob hidden w-24 shrink-0 sm:block" />
      </div>
    </div>
  );
}
