# Task List: The Canvas (v1)

**Source PRD**: `0005-prd-canvas.md`

## Current State Assessment

- Next.js 15 / React 19 app, Astryx design system installed alongside Tailwind v4 (`app/globals.css`).
- `app/api/tts/route.ts` is the security reference: `validateOrigin` (`lib/utils/request-validator.ts`)
  → per-IP + global `RateLimiter` (`lib/utils/rate-limiter.ts`) → input validation. The `RateLimiter`
  class is not exported; new limiters are added as named instances in the same file.
- No music, lyrics or moderation code exists. `.env.local` has no keys for them yet.
- Lesson progress is completion-only (`lib/utils/activity-tracking.ts`); Zhorai's completion id is
  `how-machines-learn`. A same-origin iframe writes the same localStorage, so the parent canvas can
  pick up completion via the `storage` event without touching lesson code.
- `@dnd-kit/core` is installed, but it doesn't handle scaled (zoomed) coordinate spaces well. The
  canvas uses a small custom pointer-based pan/zoom/drag instead (PRD §3 allows this).
- **Lyrics LLM choice:** Claude's Messages API does not return token logprobs, so lyrics use OpenAI
  Chat Completions (`logprobs: true, top_logprobs: 5`). Moderation uses OpenAI's free moderation
  endpoint (same key) plus a local blocklist.
- **Mock providers for development:** with no API keys set, `lyrics` and `music` fall back to mock
  providers (template lyrics, a synthesized WAV melody) so the whole flow is testable locally.
  Mocks are refused when `NODE_ENV=production`.

## Relevant Files

- `types/canvas.ts` — Card, song, lesson, Zhorai message and canvas-state types.
- `lib/canvas/canvas-storage.ts` (+ `__tests__/canvas-storage.test.ts`) — localStorage persistence, versioned, behind a swappable interface.
- `lib/canvas/audio-store.ts` — IndexedDB store for song audio blobs.
- `lib/canvas/placement.ts` (+ test) — auto-placement of new cards.
- `lib/data/canvas-content.ts` — Zhorai greeting, menu choices, progress copy, side-panel lines.
- `lib/data/moderation-blocklist.ts` — local blocklist.
- `lib/context/canvas-context.tsx` — provider: cards, viewport, onboarding, song generation, Zhorai messages.
- `lib/services/song/validation.ts` (+ test) — request validation for the song routes.
- `lib/services/song/moderation.ts` — blocklist + OpenAI moderation.
- `lib/services/lyrics/*` — lyrics provider interface, OpenAI, mock.
- `lib/services/music/*` — music provider interface, ElevenLabs, ACE-Step (fal.ai), mock.
- `lib/utils/rate-limiter.ts` — add `lyricsRateLimiter`, `songRateLimiter` instances.
- `app/api/song/lyrics/route.ts`, `app/api/song/generate/route.ts` — server routes.
- `app/canvas/page.tsx` — the route.
- `components/canvas/*` — board, draggable card, Zhorai corner + menu, song input/song card, lesson card, side panel, toolbar.
- `tests/e2e/canvas.spec.ts` — load → greeting → Create a song → input card (API mocked).

## Tasks

- [x] 1.0 Foundations: types, content data, storage
  - [x] 1.1 `types/canvas.ts`: card union (song, lesson), `SongRecord`, viewport, Zhorai messages, `CanvasState`
  - [x] 1.2 `lib/data/canvas-content.ts`: greeting, menu choices (Create/Teach), progress copy, side-panel lines (child vs parent)
  - [x] 1.3 `lib/canvas/canvas-storage.ts`: load/save/clear, versioned key, sanitises in-flight generation on load
  - [x] 1.4 `lib/canvas/audio-store.ts`: IndexedDB put/get/delete for audio blobs
  - [x] 1.5 `lib/canvas/placement.ts`: place new card near the last one
  - [x] 1.6 Unit tests for storage and placement
- [x] 2.0 Canvas shell: route, pan/zoom, draggable cards, persistence
  - [x] 2.1 `lib/context/canvas-context.tsx` with debounced persistence
  - [x] 2.2 `components/canvas/canvas-board.tsx`: dot grid, drag-to-pan, wheel/pinch zoom around cursor
  - [x] 2.3 `components/canvas/canvas-card.tsx`: drag anywhere (not on inputs/buttons), zoom-aware
  - [x] 2.4 `components/canvas/canvas-toolbar.tsx`: zoom −/+, reset view, start over
  - [x] 2.5 `app/canvas/page.tsx`
- [x] 3.0 Zhorai onboarding and the persistent menu
  - [x] 3.1 Zhorai corner: "Hi!" bubble → typewriter question → choice cards pop out
  - [x] 3.2 Create/Teach toggle; story/animation "Coming soon"
  - [x] 3.3 Returning visitors skip the greeting
- [x] 4.0 Song generation backend *(verified end-to-end with mock providers; ElevenLabs / ACE-Step / OpenAI adapters written against current API docs but not yet run with real keys)*
  - [x] 4.1 Validation module + rate limiters
  - [x] 4.2 Moderation (blocklist + OpenAI moderation, fail closed when the API errors)
  - [x] 4.3 Lyrics providers (OpenAI with logprobs, mock) + `/api/song/lyrics`
  - [x] 4.4 Music providers (ElevenLabs, ACE-Step via fal, mock) + `/api/song/generate`
  - [x] 4.5 Unit tests for validation and moderation blocklist
- [x] 5.0 Song cards
  - [x] 5.1 Input card: prompt / own-lyrics toggle, optional style, Create CTA
  - [x] 5.2 Generation stages UI (check → lyrics → music) with Zhorai copy; friendly error + retry
  - [x] 5.3 Song card: stacked layers, title, lyrics preview, note visual, play bar (play/pause, scrubber)
  - [x] 5.4 Remix + lightbulb placeholder states
  - [x] 5.5 Persist full song record (prompt, lyrics, logprobs, style prompt, provider, params) + audio in IndexedDB
- [x] 6.0 Teach: Zhorai lesson card
  - [x] 6.1 Lesson card with preview image + progress from activity-tracking
  - [x] 6.2 Expand to ~80% viewport card with iframe of `/lessons/how-machines-learn`; close collapses
  - [x] 6.3 Refresh progress on `storage` / `activity-completed` events
- [x] 7.0 Zhorai side panel (parent guidance)
  - [x] 7.1 Conversation-style panel, child lines vs "For grown-ups" lines
  - [x] 7.2 Event-driven lines (welcome, song started/ready/failed, lesson opened)
- [ ] 8.0 Tests, QA, PR
  - [x] 8.1 Playwright e2e `tests/e2e/canvas.spec.ts`
  - [x] 8.2 `npm test`, `npm run lint`, `npm run build`
  - [x] 8.3 Browser verification of the acceptance checklist; confirm existing routes unchanged
  - [ ] 8.4 Open milestone PR for Phoebe's review (no auto-merge)
