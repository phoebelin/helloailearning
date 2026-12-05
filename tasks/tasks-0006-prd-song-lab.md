# Task List: Song Lab — Phase 1 (port the reference, everything simulated)

**Source PRD**: `0006-prd-song-lab.md` · **Reference build**: `tasks/reference/song-lab-reference.html`
**Branch**: `feature/song-lab` (cut from `feature/canvas-v1`; merges back into it)
**Scope**: Phase 1 only. No server calls, no API keys, no audio files. Phase 2 (real audio files) and
Phase 3 (real models) are **not** started.

## Current State Assessment

- Next.js 15 / React 19, Astryx + Tailwind v4. The canvas (PRD 0005) is built on `feature/canvas-v1`:
  `app/canvas/page.tsx`, `components/canvas/*`, `lib/context/canvas-context.tsx`.
- The canvas song card (`components/canvas/song-card.tsx`) has a lightbulb ("Open it up") button that
  only shows a "coming soon" note. `ExpandedLesson` (`components/canvas/lesson-card.tsx`) is the pattern
  for a large expanded card rendered outside the zoomed layer.
- A saved `SongRecord` keeps the prompt, lyrics, style prompt and provider. Phase 1 seeds Song Lab with
  the prompt (or, for own-lyrics songs, the style); the toy models then run on it.
- Nothing for Song Lab exists yet. All engines are new, pure TypeScript and unit-testable under Jest.
- The reference look (Fredoka + Inter, tomato `#ff5a36`, chalk green `#1f5c4a`, butter `#ffd84d`) is
  not part of the Astryx theme, so Song Lab gets its own scoped stylesheet (`.song-lab` root, like
  `app/canvas/canvas.css`) and one small shared `LabButton` for its pill buttons.

## Relevant Files

- `types/song-lab.ts` — prompt intent, tokens, spec, codes, notes, card ids, trainer state.
- `lib/data/song-lab-data.ts` — topic word tables, example songs, practice lines, example prompts.
- `lib/data/song-lab-copy.ts` — every card's text, More/Simplified lines, edges, statuses.
- `lib/song-lab/rng.ts` — seeded random numbers.
- `lib/song-lab/prompt-reader.ts` (+ test) — toy topic / speed / mood / instrument detection.
- `lib/song-lab/lyrics-model.ts` (+ test) — next-word scores, softmax with temperature, sampling.
- `lib/song-lab/planner.ts` (+ test) — spec guesses, next-code options, code sampling, codes → notes.
- `lib/song-lab/synth.ts` (+ test) — pure sample synthesis; cleanup-round blur/detune/noise; bark; buzz.
- `lib/song-lab/trainer.ts` (+ test) — counting model for the practice cards.
- `lib/song-lab/grid.ts` (+ test) — grid values per round; noise-cleanup practice; compression practice.
- `lib/song-lab/audio-player.ts` — one shared AudioContext, one source at a time, play tokens.
- `lib/context/song-lab-context.tsx` — making-lane state + animations + board UI state.
- `components/song-lab/*` — board, wires, `ModelCard`, `PracticeTrainer`, `LabButton`, 12 cards.
- `components/song-lab/song-lab.css` — scoped styles, light + dark, reduced motion.
- `app/song-lab/page.tsx` — the standalone route.
- `components/canvas/song-lab-group.tsx` — Song Lab laid out on the canvas.
- `components/canvas/song-card.tsx`, `canvas-card.tsx`, `canvas-board.tsx`, `app/canvas/page.tsx`, `lib/context/canvas-context.tsx`, `lib/canvas/*`, `types/canvas.ts` — lightbulb wiring, `songLab` card kind, eased focus.
- `tests/e2e/song-lab.spec.ts` — load → type prompt → write lyrics → play song.

## Tasks

- [x] 1.0 Foundations: types, data, copy
  - [x] 1.1 `types/song-lab.ts`
  - [x] 1.2 `lib/data/song-lab-data.ts`: topics + word tables, 4 example songs, practice lines, example prompts
  - [x] 1.3 `lib/data/song-lab-copy.ts`: header, lane heads, all 12 cards (kicker, badge, title, text, More, Simplified), edges/drops labels, watch-through statuses
- [x] 2.0 Engines in `lib/song-lab/` with unit tests
  - [x] 2.1 `rng.ts`, `prompt-reader.ts`
  - [x] 2.2 `lyrics-model.ts`
  - [x] 2.3 `planner.ts`
  - [x] 2.4 `synth.ts`
  - [x] 2.5 `trainer.ts`
  - [x] 2.6 `grid.ts` (making grid, cleanup practice, compression practice)
  - [x] 2.7 Unit tests for all of the above
- [x] 3.0 Audio + state
  - [x] 3.1 `audio-player.ts`: shared AudioContext on first gesture, stop previous source, play tokens
  - [x] 3.2 `song-lab-context.tsx`: prompt (debounced), intent, tokens, Surprise, spec, codes, seed, round, animations (write the rest, write the tune, cleanup rounds), collapse/highlight/status
- [x] 4.0 Board shell
  - [x] 4.1 Scoped stylesheet + Fredoka font, light/dark, focus rings, 44 px targets, reduced motion
  - [x] 4.2 `ModelCard` (kicker, badge, title, body, More toggle, lock + How it learned), `LabButton`, canvas-drawing hook
  - [x] 4.3 `SongLabBoard`: two bands, lane heads, 6-column grid, header (Watch / Hide-Show), status line
  - [x] 4.4 `Wires`: arrows + chips, lyrics route, examples rail, "fixed after learning" drops; ResizeObserver on board and cards
- [x] 5.0 Making lane cards
  - [x] 5.1 Your prompt (textarea, example chips, "picked up" line)
  - [x] 5.2 Lyrics model (lyric with gap, top-4 bars, pick, Let it pick, Write the rest, Start over, Surprise)
  - [x] 5.3 Planner (spec with from-your-prompt/guessed tags, 20 code tiles, Write the tune, Hear the tune, tap a tile, Guess again)
  - [x] 5.4 Diffusion model (grid canvas, Round slider, Listen as it cleans, Hear round N, New dice roll)
  - [x] 5.5 Decoder (waveform, Zoom in to numbers, Play decoded / without decoding)
  - [x] 5.6 Your song (karaoke lyrics, progress, Play your song)
- [x] 6.0 Learning lane cards
  - [x] 6.1 Example songs (cover art, play/stop, lyric line highlight)
  - [x] 6.2 `PracticeTrainer` + Learning to guess words
  - [x] 6.3 Turning songs into codes (slices, give codes, tap to hear + twins)
  - [x] 6.4 Learning to guess codes (PracticeTrainer with code tiles)
  - [x] 6.5 Learning to clean up noise (step row, three panels, noise slider, match meter, practise ×1/×100/reset)
  - [x] 6.6 Learning to compress sound (original vs copy, difference, meter, practise, hear, dog bark)
- [x] 7.0 Board behaviours + route
  - [x] 7.1 Watch a song get made (steps the six making cards with status + animations)
  - [x] 7.2 Hide/Show how they learned; How it learned opens the lane, scrolls to and highlights the card
  - [x] 7.3 `app/song-lab/page.tsx`
- [x] 8.0 Canvas lightbulb (last)
  - [x] 8.1 Lightbulb on a ready song card lays Song Lab's cards straight onto the canvas as one group (`songLab` card kind, persisted), seeded with that song's prompt. The group moves beside the song (prompt card level with it) into free space, and the view eases (650 ms) to the prompt card. New cards of any kind go to the nearest free spot, using each card's measured size, so cards never stack. Lane bands are lightly tinted on the canvas; drag the group by its title, drag anywhere else to pan; "How it learned" and the watch-through pan the canvas. Opening again focuses the same group. Remix stays "coming soon".
- [x] 9.0 Tests, QA
  - [x] 9.1 Playwright `tests/e2e/song-lab.spec.ts`
  - [x] 9.2 `npm test`, `npm run lint`, `npm run build`; existing canvas e2e still passes
  - [x] 9.3 Browser check against the PRD §8 checklist; existing routes unchanged
