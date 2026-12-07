## Relevant Files

- `app/page.tsx` - The `/` route. Rebuilt to compose the new landing sections inside `AppShell`; keeps the `Suspense`-wrapped `WaitlistRedirectListener`.
- `app/tokens.css` - Adds the PRD 0007 palette as `--color-lp-*` Tailwind/Astryx theme tokens (the only place the landing page's hex values live).
- `components/landing/landing.css` - Scoped (`.landing`) keyframes, wallpaper/dot-grid backgrounds and `prefers-reduced-motion` reset, all built on the `lp` tokens.
- `components/landing/fonts.ts` - Young Serif, Figtree and Caveat via `next/font/google`, exposed as CSS variables.
- `components/landing/landing-nav.tsx` - Wordmark + anchor links + "Join the waitlist" (calls `useWaitlist().openWaitlist`).
- `components/landing/landing-waitlist.tsx` - `LandingWaitlistProvider` (shared joined state + submit to `/api/waitlist`) and the `WaitlistForm` used by hero and closing CTA.
- `components/landing/browser-frame.tsx` - Browser window chrome (dots + address pill) around demo content.
- `components/landing/hero.tsx` - Eyebrow, H1 with highlighter, subhead, hero waitlist form.
- `components/landing/song-lab-try-it.tsx` - Full-bleed "Try it" section: kid's Song Lab lyrics card driven by the real lyrics model.
- `components/landing/parent-prompt.tsx` - The "Ask them now" parent phone card.
- `components/landing/feature-row.tsx` - Alternating text/demo row with a demo panel.
- `components/landing/create-demo.tsx` - Story / Music / Animation segmented control + the three demos.
- `components/landing/zhorai-demo.tsx` - Scripted teach-Zhorai demo.
- `components/landing/share-demo.tsx` - Scripted share-with-family demo.
- `components/landing/why-it-matters.tsx` - Pastel stats band + three value-prop cards.
- `components/landing/closing-cta.tsx` - Monsters, closing headline and second waitlist form.
- `lib/data/landing-content.ts` - All landing copy and demo content (story pages, lyrics, facts, recipients, replies, stats, value props).
- `lib/landing/demo-logic.ts` - Pure logic: Zhorai answer, parent-prompt phase/question, guess labels.
- `lib/landing/__tests__/demo-logic.test.ts` - Jest tests for the Zhorai answer logic and the parent-prompt phase logic.
- `tests/e2e/landing-page.spec.ts` - Playwright: load `/` → pick a song idea → tap a guess → lyric grows → submit waitlist (API mocked).
- `tests/e2e/verify-waitlist-forms.spec.ts`, `tests/e2e/verify-waitlist-api.spec.ts` - Old homepage waitlist checks updated for the one-step form.
- `components/hero.tsx`, `components/features.tsx`, `components/testimonials.tsx` - Old landing sections; removed (only `/` used them; testimonials were placeholders).

### Notes

- Unit tests live in `__tests__` folders next to the code they test.
- Use `npx jest [optional/path/to/test/file]` to run tests; `npx playwright test tests/e2e/landing-page.spec.ts --project=chromium` for the e2e test.
- Scope is the `/` route only. `/canvas`, `/song-lab`, `/courses`, the shared `components/nav.tsx` and the lessons are untouched.
- The Song Lab engine (`lib/song-lab/lyrics-model.ts`, `lib/data/song-lab-data.ts`, `lib/song-lab/prompt-reader.ts`) is reused as-is, not re-implemented.

## Tasks

- [x] 1.0 Foundations: tokens, fonts, content data and pure logic
  - [x] 1.1 Add the PRD palette to `app/tokens.css` as `--color-lp-*` theme tokens (page, ink, on-ink, muted, muted-2, body-2, panel, hairline, border, accent, wallpaper base + 4 blobs, dot grid, raised shadow tint).
  - [x] 1.2 Create `components/landing/fonts.ts` loading Young Serif, Figtree (400–800) and Caveat (500–700) as CSS variables.
  - [x] 1.3 Create `components/landing/landing.css` with the reference keyframes (`fadeup`, `slidein`, `pop`, `bob`, `jump`, `blink`, `eqb`, `walk`, `hop`, `heart`), interaction classes, wallpaper + dot-grid backgrounds and the reduced-motion reset, all scoped to `.landing`.
  - [x] 1.4 Create `lib/data/landing-content.ts` with every piece of copy and demo data from the reference.
  - [x] 1.5 Create `lib/landing/demo-logic.ts` (Zhorai answer, parent-prompt phase + question, guess label/italic) and unit tests in `lib/landing/__tests__/demo-logic.test.ts`.
- [x] 2.0 Page shell, nav, hero and shared waitlist form
  - [x] 2.1 `LandingWaitlistProvider` + `WaitlistForm` (`hero` / `cta` variants): POST email to `/api/waitlist`, inline errors, visually hidden label, privacy link, shared success state with pop-in.
  - [x] 2.2 Nav: wordmark in Young Serif, Try it / How it works / Why it matters links, black "Join the waitlist" button wired to `openWaitlist`; hero form scrolls into view and focuses on the signal.
  - [x] 2.3 Hero: Caveat eyebrow, H1 with yellow highlighter on "together.", subhead, form, small print.
  - [x] 2.4 Rebuild `app/page.tsx` around `AppShell` with the new sections; keep `WaitlistRedirectListener` in `Suspense`; remove `Hero`/`Features`/`Testimonials`.
- [x] 3.0 "Try it" hero demo (Song Lab lyrics + parent phone)
  - [x] 3.1 `BrowserFrame` component (address prop, `size` for hero vs feature rows).
  - [x] 3.2 Full-bleed pastel wallpaper section with the dot-grid canvas body.
  - [x] 3.3 Kid's card: 3 example-prompt chips, lyric with fade-up words and blinking blank, top-3 guess bars with animated widths, italic "new line"/"the end", "It guessed the end." — all from `candidates`/`softmax`/`sample` at temperature 1.
  - [x] 3.4 "Let it finish" (one writer at a time, ~320ms per token, cleared on unmount / Start over / chip change) and "Start over"; Coda bobs while writing.
  - [x] 3.5 Parent phone "Ask them now" card: phase-driven question that slides in on change; "Asked it" toggle that resets when the lyric changes.
- [x] 4.0 Feature rows and demos
  - [x] 4.1 `FeatureRow` (numbered label, H2, body, extra slot, "→" link, `reverse`), demo panel + browser window.
  - [x] 4.2 Create row: segmented tablist with sliding pill in the text column; Story (3 pages, Back/Next/Start again, monster per page), Music (play/pause, 24 EQ bars, line highlight every 1.4s), Animation (Mori walk + hop paused until Play, 6-frame filmstrip, caption).
  - [x] 4.3 Learn row: Zhorai fact chips → "Inside Zhorai's mind" panel, ask button with the three answer cases, toggling clears the answer.
  - [x] 4.4 Share row: song card, recipient chips, Send → message slides onto the phone, reply + hearts ~1.4s later, recipient change resets; timers cleared on unmount.
- [x] 5.0 Why it matters, value props and closing CTA
  - [x] 5.1 Pastel band with eyebrow, H2 and the two sourced stats.
  - [x] 5.2 Three raised value-prop cards with black numbered circles.
  - [x] 5.3 Closing CTA: four monsters (bob on hover, jump after signup), H2, shared waitlist form, small print.
- [ ] 6.0 Tests, QA and PR
  - [x] 6.1 Playwright e2e `tests/e2e/landing-page.spec.ts` (API mocked); update the old homepage waitlist specs for the one-step form.
  - [x] 6.2 `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build` pass.
  - [x] 6.3 Verify on localhost (desktop 1280×800 + phone 390×844): form above the fold, no horizontal scroll, demos work, no console errors.
  - [x] 6.4 Land the work: Phoebe chose a direct merge into `feature/canvas-v1` instead of a PR. Open questions (PRD §9) are in the hand-over note.
