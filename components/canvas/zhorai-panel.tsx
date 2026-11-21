'use client';

/**
 * Zhorai side panel (PRD 0005 §7): a conversation addressed to the child by
 * default, with parent-guidance lines clearly marked "For grown-ups".
 */

import React, { useEffect, useRef } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Users, X } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';
import { SIDE_PANEL_COPY, ZHORAI_IMAGE } from '@/lib/data/canvas-content';
import type { ZhoraiMessage } from '@/types/canvas';

function MessageBubble({ message }: { message: ZhoraiMessage }) {
  if (message.audience === 'parent') {
    return (
      <div data-testid="zhorai-msg-parent" className="ml-10 flex flex-col gap-1 rounded-xl border border-dashed border-info bg-info-muted p-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-info">
          <Users size={14} aria-hidden /> {SIDE_PANEL_COPY.parentLabel}
        </span>
        <Text type="body" size="sm">{message.text}</Text>
      </div>
    );
  }
  return (
    <div data-testid="zhorai-msg-child" className="flex items-start gap-2">
      <img src={ZHORAI_IMAGE} alt="" className="h-8 w-8 shrink-0 object-contain" />
      <div className="rounded-2xl rounded-tl-sm bg-brand-muted px-3 py-2">
        <Text type="body" size="sm">{message.text}</Text>
      </div>
    </div>
  );
}

export function ZhoraiPanel() {
  const { isPanelOpen, setPanelOpen, messages } = useCanvas();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isPanelOpen) endRef.current?.scrollIntoView({ block: 'end' });
  }, [isPanelOpen, messages.length]);

  if (!isPanelOpen) return null;

  return (
    <aside
      data-testid="zhorai-panel"
      aria-label="Zhorai conversation"
      className="canvas-panel-in absolute bottom-0 right-0 top-0 z-50 flex w-[380px] flex-col border-l border-hairline bg-white shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
        <div className="flex items-center gap-2">
          <img src={ZHORAI_IMAGE} alt="" className="h-9 w-9 object-contain" />
          <Heading level={3}>{SIDE_PANEL_COPY.title}</Heading>
        </div>
        <IconButton icon={<X size={18} />} label="Close Zhorai panel" tooltip={SIDE_PANEL_COPY.close} variant="ghost" onClick={() => setPanelOpen(false)} />
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <Text type="supporting" color="secondary">{SIDE_PANEL_COPY.empty}</Text>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        <div ref={endRef} />
      </div>
    </aside>
  );
}
