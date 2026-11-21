'use client';

/**
 * Zhorai in the bottom-right corner (PRD 0005 §4).
 * First visit: "Hi!" → types "What would you like to do today?" → choice cards
 * pop out and stay as the persistent menu. Returning visitors see the menu at once.
 * Clicking Zhorai opens the side panel.
 */

import React, { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { BookOpen, Clapperboard, Music, PenLine, Send } from 'lucide-react';
import { useCanvas } from '@/lib/context/canvas-context';
import { ASK_ZHORAI_COPY, GREETING, MENU_CHOICES, MENU_MODES, SIDE_PANEL_COPY, ZHORAI_IMAGE } from '@/lib/data/canvas-content';
import { interpretRequest } from '@/lib/canvas/intent';
import type { MenuChoiceId, MenuMode } from '@/types/canvas';

type Phase = 'hello' | 'typing' | 'menu';

const CHOICE_ICONS: Record<MenuChoiceId, React.ReactNode> = {
  'create-song': <Music size={20} aria-hidden />,
  'create-story': <PenLine size={20} aria-hidden />,
  'create-animation': <Clapperboard size={20} aria-hidden />,
  'teach-zhorai': <BookOpen size={20} aria-hidden />,
};

function useGreeting(hasOnboarded: boolean, isHydrated: boolean, onDone: () => void) {
  const [phase, setPhase] = useState<Phase>('hello');
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!isHydrated) return;
    if (hasOnboarded) {
      setPhase('menu');
      setTyped(GREETING.question);
      return;
    }
    setPhase('hello');
    setTyped('');
    const toTyping = setTimeout(() => setPhase('typing'), GREETING.helloMs);
    return () => clearTimeout(toTyping);
    // Only re-run when onboarding resets (e.g. "Start over").
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, hasOnboarded === false]);

  useEffect(() => {
    if (phase !== 'typing') return;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTyped(GREETING.question.slice(0, i));
      if (i >= GREETING.question.length) {
        clearInterval(timer);
        setTimeout(() => {
          setPhase('menu');
          onDone();
        }, 250);
      }
    }, GREETING.typeCharMs);
    return () => clearInterval(timer);
  }, [phase, onDone]);

  return { phase, typed };
}

export function ZhoraiCorner() {
  const {
    isHydrated,
    hasOnboarded,
    completeOnboarding,
    menuMode,
    setMenuMode,
    chooseMenuItem,
    unreadCount,
    isPanelOpen,
    setPanelOpen,
  } = useCanvas();
  const { phase, typed } = useGreeting(hasOnboarded, isHydrated, completeOnboarding);
  const [soonId, setSoonId] = useState<MenuChoiceId | null>(null);
  const [request, setRequest] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  /** Bumped to re-play the menu's pop-in so it catches the eye. */
  const [menuFlash, setMenuFlash] = useState(0);

  if (!isHydrated) return null;

  const flashSoon = (id: MenuChoiceId) => {
    setSoonId(id);
    setTimeout(() => setSoonId((cur) => (cur === id ? null : cur)), 1800);
  };

  // The typed text stays on-device and is dropped after matching (never stored).
  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!request.trim()) return;
    const intent = interpretRequest(request);
    setRequest('');
    if (intent.kind === 'choice') {
      const choice = MENU_CHOICES.find((c) => c.id === intent.id)!;
      setMenuMode(choice.mode);
      setReply(ASK_ZHORAI_COPY.replies[intent.id]);
      if (choice.isComingSoon) flashSoon(choice.id);
      else chooseMenuItem(choice.id);
      return;
    }
    setReply(ASK_ZHORAI_COPY.replies[intent.kind]);
    setMenuFlash((n) => n + 1);
  };

  const choices = MENU_CHOICES.filter((c) => c.mode === menuMode);

  return (
    <div
      data-testid="zhorai-corner"
      className="pointer-events-none absolute bottom-6 right-6 z-30 flex flex-col items-end gap-3"
      style={{ width: 340 }}
    >
      {phase === 'menu' && (
        <div
          key={menuFlash}
          data-testid="canvas-menu"
          className="pointer-events-auto flex w-full flex-col gap-3 rounded-2xl border border-hairline bg-white p-4 shadow-lg canvas-menu-pop"
        >
          <ToggleButtonGroup
            label="What kind of project"
            type="single"
            value={menuMode}
            onChange={(v) => v && setMenuMode(v as MenuMode)}
          >
            {MENU_MODES.map((m) => (
              <ToggleButton key={m.value} value={m.value} label={m.label} />
            ))}
          </ToggleButtonGroup>
          <div className="flex flex-col gap-2">
            {choices.map((choice, i) => (
              <button
                key={choice.id}
                type="button"
                data-testid={`menu-choice-${choice.id}`}
                aria-disabled={choice.isComingSoon || undefined}
                onClick={() => {
                  if (choice.isComingSoon) {
                    flashSoon(choice.id);
                    return;
                  }
                  chooseMenuItem(choice.id);
                }}
                className={`canvas-choice-pop flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  choice.isComingSoon
                    ? 'cursor-not-allowed border-hairline bg-fill text-fg-muted'
                    : 'border-hairline bg-white text-fg hover:border-brand hover:bg-brand-muted'
                }`}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    choice.isComingSoon ? 'bg-white' : 'bg-brand-muted text-brand'
                  }`}
                >
                  {CHOICE_ICONS[choice.id]}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold">{choice.title}</span>
                  <span className="text-xs text-fg-muted">
                    {soonId === choice.id ? 'Not ready yet — check back soon!' : choice.description}
                  </span>
                </span>
                {choice.isComingSoon && <Badge variant="neutral" label="Coming soon" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'menu' && (
        <div
          data-testid="zhorai-bubble"
          aria-live="polite"
          className="pointer-events-auto mr-[108px] max-w-[232px] self-end rounded-2xl rounded-br-sm border border-hairline bg-white px-4 py-3 shadow-md"
        >
          <Text type="body" size="sm">{reply ?? GREETING.question}</Text>
        </div>
      )}

      <div className="flex w-full items-end justify-end gap-3">
        {phase === 'menu' ? (
          <form
            data-testid="ask-zhorai"
            onSubmit={handleAsk}
            className="pointer-events-auto mb-6 flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-hairline bg-white p-2 shadow-md"
          >
            <span className="min-w-0 flex-1">
              <TextInput
                label={ASK_ZHORAI_COPY.label}
                isLabelHidden
                placeholder={ASK_ZHORAI_COPY.placeholder}
                value={request}
                onChange={(v) => setRequest(v.slice(0, 200))}
              />
            </span>
            <IconButton
              type="submit"
              icon={<Send size={16} />}
              label={ASK_ZHORAI_COPY.send}
              variant="primary"
              isDisabled={!request.trim()}
            />
          </form>
        ) : (
          <div
            data-testid="zhorai-bubble"
            aria-live="polite"
            className="pointer-events-auto relative max-w-[220px] rounded-2xl rounded-br-sm border border-hairline bg-white px-4 py-3 shadow-md"
          >
            <Text type="body" size="sm">
              {phase === 'hello' ? GREETING.hello : typed}
              {phase === 'typing' && <span className="canvas-caret" aria-hidden>|</span>}
            </Text>
          </div>
        )}
        <button
          type="button"
          data-testid="zhorai-avatar"
          onClick={() => setPanelOpen(!isPanelOpen)}
          aria-label={SIDE_PANEL_COPY.open}
          title={SIDE_PANEL_COPY.open}
          className="pointer-events-auto relative h-24 w-24 shrink-0 rounded-full transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          <img src={ZHORAI_IMAGE} alt="Zhorai" className="h-full w-full object-contain canvas-zhorai-bob" />
          {unreadCount > 0 && !isPanelOpen && (
            <span
              data-testid="zhorai-unread"
              className="absolute right-1 top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white"
            >
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
