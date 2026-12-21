'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { MindmapVisualization, MindmapVisualizationMobile } from '@/components/activity/mindmap-visualization';
import { FEATURE_ROWS, ZHORAI_SCREEN } from '@/lib/data/landing-content';
import { cn } from '@/lib/utils';
import type { MindmapNode } from '@/types/activity';
import { FeatureRow } from './feature-row';

const MAP_HEIGHT = 340;
/** Below this the radial map gets cramped; the activity itself switches to its grid layout there too. */
const MIN_RADIAL_WIDTH = 420;

/**
 * 02 · Learn how AI works: the real Zhorai "teach me" screen, a few sentences
 * in, with Zhorai's brain open. The mind map is the activity's own component;
 * hovering a circle shows (and highlights) the sentence that taught it.
 */
export function LearnRow() {
  const s = ZHORAI_SCREEN;
  const mapBox = useRef<HTMLDivElement>(null);
  const [mapWidth, setMapWidth] = useState(0);
  const [active, setActive] = useState<readonly string[]>([]);

  const radial = mapWidth >= MIN_RADIAL_WIDTH;
  const onNode = (node: MindmapNode | null) => setActive(node && !node.id.startsWith('center') ? node.sourceSentences : []);

  // The mind map lays itself out for a fixed width, so measure its box.
  useEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setMapWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <FeatureRow {...FEATURE_ROWS.learn} reverse demoBodyClassName="flex flex-col gap-5 text-[15px] text-black">
      <p className="m-0 leading-7">{s.prompt}</p>

      <div className="flex flex-col gap-3 rounded-xl border border-black p-4 sm:p-5">
        <p className="m-0 leading-7">{s.learnedTitle}</p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="zhorai-sentences">
          {s.sentences.map((line) => (
            <li
              key={line}
              className={cn(
                'rounded-xl px-3 py-1 font-semibold leading-7 underline decoration-fg-subtle decoration-dotted underline-offset-4 transition-colors',
                active.includes(line) && 'bg-[#F4F0FF]',
              )}
            >
              {line}
            </li>
          ))}
        </ul>
        {/* The activity's buttons, shown for the look only. */}
        <div className="flex flex-wrap items-center gap-3" aria-hidden="true">
          <span className="inline-flex h-11 items-center gap-2 rounded-xl bg-lp-ink px-5 text-sm font-semibold text-white">
            <Mic className="h-5 w-5" />
            {s.speakButton}
          </span>
          <span className="inline-flex h-11 items-center rounded-xl border border-hairline-strong px-5 text-sm font-semibold">
            {s.brainButton}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3" data-testid="zhorai-mind">
        <p className="m-0 leading-7">{s.brainIntro}</p>
        <div className="flex items-start gap-4">
          <div
            ref={mapBox}
            className="min-w-0 flex-1 rounded-lg border border-hairline bg-white p-3"
            style={{ minHeight: radial ? MAP_HEIGHT + 24 : undefined }}
          >
            {mapWidth > 0 && !radial && <MindmapVisualizationMobile data={s.mindmap} onNodeClick={onNode} onNodeHover={onNode} />}
            {radial && (
              <MindmapVisualization
                data={s.mindmap}
                width={mapWidth}
                height={MAP_HEIGHT}
                animated={false}
                onNodeHover={onNode}
              />
            )}
          </div>
          <img src="/images/zhorai.png" alt="Zhorai" className="lp-hoverbob hidden w-24 shrink-0 sm:block" />
        </div>
      </div>
    </FeatureRow>
  );
}
