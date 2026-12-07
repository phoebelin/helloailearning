# PRD 0007 — Landing page redesign ("Kitchen Table v4")

Build brief for Claude Code. This file lives in `tasks/`, the reference build in `tasks/reference/landing-page-reference.dc.html`. Follow the repo's usual flow: PRD → task list (`ai-dev-tasks/generate-tasks.md`) → implement task by task.

**Design source of truth:** the "Kitchen Table v4 · Browser demos, alternating rows" artboard on the design canvas: https://claude.ai/code/artifact/cb3c7fcc-dcf6-4293-954e-b4827d8a1871 (open it and press Play to try every interaction). The file in `tasks/reference/` is the exact source of that artboard, with image paths already pointed at `public/images/`.

**Reading the reference file.** It is a "Design Component" (`.dc.html`), not a runnable page:
- `{{ name }}` is a value from `renderVals()` in the `<script type="text/x-dc">` block at the bottom.
- `<sc-if value="{{ x }}">` is a conditional and `<sc-for list="{{ xs }}" as="x">` is a loop.
- `onClick="{{ fn }}"` binds a handler from `renderVals()`.
- All styling is inline; animations are CSS classes in the `<helmet><style>` block at the top.

Port its layout, copy, behavior and animations into React components. Don't copy the markup verbatim.

---

## 1. Overview

The current landing page (`app/page.tsx` → `Hero`, `Features`, `Testimonials`) is generic: a centered headline, static images and placeholder testimonials. It also describes the old vision (bite-sized lessons).

The new page sells the Nov 2026 vision: *families make songs, stories and films with AI, then open them up to see how they work.* Instead of images, it lets visitors try real slices of the product, and it puts the waitlist call to action front and center.

Brand direction: **fun and inviting, yet professional**. The page itself stays nearly black and white. The monsters (Coda, Pippy, Zhorai, Mori) and one soft pastel "desktop wallpaper" carry the color.

## 2. Goals

1. Waitlist signup is the primary action, visible without scrolling.
2. A visitor can try a real piece of the product (Song Lab's lyrics model) in the hero, with no signup.
3. The three pillars (create, learn how AI works, share) are each shown with a working mini demo.
4. The value proposition for parents is clear in one band of copy plus three cards.
5. The page works at phone width and respects `prefers-reduced-motion`.

## 3. User stories

- As a parent who lands on the page, I immediately understand what this is and can join the waitlist in one step.
- As a curious parent, I can poke the hero demo and see an AI "guess the next word", so I get what "open it up" means.
- As a parent, I can flip between Story / Music / Animation to see what my kid could make.
- As a parent, I can teach Zhorai a fact and ask it a question, and see that AI only knows what it was taught.
- As a parent, I can see how sharing a creation with family would feel.

## 4. Page structure and functional requirements

Sections, top to bottom (reference file line numbers in brackets):

### 4.1 Nav [L61]
1. Wordmark "Hello AI Learning" in Young Serif, with **no** character image.
2. Links: Try it (`#try`), How it works (`#features`), Why it matters (`#impact`), and a **Join the waitlist** button (black, rounded).
3. Keep the existing behavior where the nav button opens and scrolls to the waitlist form (`useWaitlist().openWaitlist`, `WaitlistRedirectListener` in `app/page.tsx`).

### 4.2 Hero [L74]
4. Handwritten eyebrow (Caveat): "for parents & kids, side by side".
5. H1 (Young Serif): "The AI project you'll actually do **together.**". "together." gets a yellow highlighter underline (`linear-gradient(transparent 60%, #F7D774 60%)`).
6. Subhead: "Make a song, a story or a film with your kid. Then open it up and discover, together, how the AI made it."
7. **Waitlist form, front and center:** one white raised bar with an email input and a black "Join the waitlist" button, plus "Free for your family's first projects · For parents and guardians" underneath.
   - Submit to the existing `POST /api/waitlist`. `name` is optional there, so email alone is enough.
   - On success, swap the form for "You're on the list. See you at the table." with a pop-in animation.
   - Show API errors inline.
   - Keep the label (visually hidden) and the privacy policy link.

### 4.3 Try it: hero demo in a browser window [L92–200]
8. A **full-bleed** section with a pastel desktop-wallpaper background: lavender base `#EEE9F6` with soft radial blobs of peach `#FFD9C9` (top left), sky `#CFE3F7` (top right), mint `#D6EEDC` (bottom right) and butter `#FBEBB8` (bottom left). The exact gradient string is on the reference `<section id="try">`.
9. Centered **browser window** (max-width 1120px, radius 18px, big soft shadow):
   - title bar with three grey dots and an address pill reading `hello-ai.app/canvas/biscuits-big-day`;
   - body with the canvas dot grid (`#F7F7F8`, `radial-gradient(circle, #D4D4D8 1.2px, transparent 1.3px)`, 24px). This matches `components/canvas/canvas-board.tsx`.
10. **Kid's screen card** (white), using the real Song Lab lyrics model:
    - "1. Pick a song idea": three example-prompt chips from `EXAMPLE_PROMPTS` (dog / ocean / birthday party).
    - The lyric being written, in Young Serif, with words fading up and a blinking dashed blank at the end.
    - "2. The AI's guesses for the next word. Tap one.": the **top 3** guesses as bar buttons with percentages. Bars animate their width. "new line" and "the end" are shown in italics.
    - Controls: **Let it finish** (writes the rest, one token about every 320ms) and **Start over**.
    - Caption under the window: "That's how AI writes: one guess at a time. In the app, you can open up every step of the song."
    - **Use the real engine:** `candidates`, `softmax` and `sample` from `lib/song-lab/lyrics-model.ts`, with `TOPICS` and `EXAMPLE_PROMPTS` from `lib/data/song-lab-data.ts`. Temperature is fixed at 1; no Surprise slider. Don't re-implement the word tables.
11. **Parent's phone** next to the kid's screen: an "Ask them now" card whose question changes with what's happening, sliding in on each change.
    - Before the first word: "Which word do you think it'll guess first?"
    - After a pick: "Why do you think '{top guess}' is its top guess?"
    - At the end: "Is that what you would have written? What would you change?"
    - An **Asked it** button toggles to a check state, and resets when the lyric changes.
12. Coda bobs while "Let it finish" is running.

### 4.4 Feature rows: alternating left/right, Cursor-style [L203]
Each row has a text column (numbered label, H2, one paragraph, a "→" link) and a demo column. The demo column is a light panel (`#F4F2EC`, radius 32px) holding a browser window (white, radius 16px, address bar). Rows alternate: text-left, demo-left, text-left.

13. **01 · Create with AI** (text left).
    - H2: "Stories, songs and films they'll want to show off." Body: "Your kid brings the idea. The AI helps make it real in a minute, so the fun comes first."
    - The **Story / Music / Animation switch sits in the text column**, under the paragraph. It's a segmented control with a sliding black pill.
    - It drives the demo window at `hello-ai.app/create`:
      - **Story:** a 3-page picture book (scene panel plus text page). Back / Next page. The monster changes per page (Pippy, Coda, Zhorai), and the text fades in. Last page's button reads "Start again".
      - **Music:** a "Biscuit's Big Day" player. Play/pause animates 24 black equalizer bars, and the current lyric line highlights and nudges right every 1.4s. Lines: "My dog runs in the park", "My puppy barks at me", "Oh my best friend", "Little dog loves to play".
      - **Animation:** a neutral scene where Mori walks and hops across (CSS `walk` + `hop`, paused until Play), with a 6-frame filmstrip and the caption "A film is just lots of pictures in a row. Open it up to see each one."
14. **02 · Learn how AI works** (demo left).
    - H2: "Open it up and see what's really inside." Body: "Teach an AI, then look inside its mind. Kids discover for themselves that AI only knows what it was taught."
    - Demo `hello-ai.app/teach-zhorai`:
      - Four toggle chips to teach Zhorai: Whales breathe air / Sharks have gills / Dolphins breathe air / Octopuses have 8 arms.
      - Each taught fact pops into an "Inside Zhorai's mind" panel. When the panel is empty it says "Nothing yet. It only knows what you teach it."
      - An **"Zhorai, is a dolphin a fish?"** button shows an answer:
        - if the dolphin fact was taught → correct answer + "It answered from what you taught it.";
        - if other facts were taught → a wrong guess + "Wrong! It never learned about dolphins. Teach it, then ask again.";
        - if nothing was taught → "I don't know anything about the ocean yet."
      - Toggling a fact clears the answer.
15. **03 · Share with family & friends** (text left).
    - H2: "Made for grandma. Built to be opened." Body copy is in the reference.
    - Demo `hello-ai.app/share`:
      - A song card plus recipient chips (Grandma / Best friend / Class) and a **Send** button.
      - On send, a message slides onto the recipient's phone ("Loretta sent you a song" + "Open it up to see how it was made").
      - About 1.4s later a reply bubble slides in with floating hearts. Each recipient has its own phone title and reply (see `PEOPLE` in the reference).
      - Changing the recipient resets the demo.

### 4.5 Why it matters band [L421]
16. A full-width band with the same pastel wallpaper treatment, and dark text:
    - handwritten "why it matters";
    - H2: "To a kid, AI is magic. Magic doesn't build a mind." (up to 48px);
    - two stats as dark Young Serif numbers at 80px, each with its source link:
      - 30% — "of K-12 kids already use AI. Most have no idea how it works." (PACE link)
      - 88% — "of parents say AI will be necessary for their child's future." (ZDNet link)
17. Three value-prop cards on the page background (no band color, **no hairlines**). Each is a raised white card (radius 28px, soft shadow) with a solid black numbered circle (1, 2, 3), a Young Serif heading and one line:
    - 1 · Kids make real things — Songs, stories and films they're proud to share. Not worksheets.
    - 2 · Every creation opens up — They see how the AI made it, one guess at a time, and learn to ask "is that right?"
    - 3 · You do it together — Prompts on your screen help you ask the right question at the right moment.

### 4.6 Closing CTA [L461]
18. On the page background (no band color):
    - the four monsters in a row (they bob on hover, and jump after a successful signup);
    - H2: "Make your first thing together.";
    - the same waitlist form and success state as the hero, sharing state so a signup in either place shows success in both;
    - the small print line with the privacy link.

### 4.7 Cross-cutting
19. Interactions must work by keyboard: real `<button>`s, `aria-pressed` / `aria-selected` / `role="tab"` as in the reference, visible focus, and touch targets of at least 44px.
20. `@media (prefers-reduced-motion: reduce)` turns off all animations and transitions, as the reference does.
21. Responsive:
    - rows stack at phone width (the reference uses `flex-wrap` with flex-basis values);
    - the hero kid and parent screens stack;
    - no horizontal scroll.
22. Remove `components/testimonials.tsx` from the page. Its quotes are placeholders, so don't ship them.

## 5. Non-goals
- No changes to `/canvas`, `/song-lab`, `/courses` or the lesson routes.
- No real sending, sharing, accounts or AI calls. The share and Zhorai demos are scripted. The Song Lab demo runs the existing in-browser toy model only.
- No new API routes. Don't change the `/api/waitlist` contract.
- No dark mode for this page in this pass.

## 6. Design specification

**Colors** (the page is near-monochrome; the monsters carry the color):

| Role | Value |
|---|---|
| Page background | `#FAFAF7` |
| Ink (text, buttons) | `#1B1B1F` |
| Text on ink | `#FAFAF7` |
| Muted text | `#55555E`, `#66666E` |
| Panel / chip tint | `#F4F2EC` |
| Borders | `#ECEAE4`, `#DCD9D2` |
| Accent (sparingly: "together." highlight only) | `#F7D774` |
| Pastel wallpaper (try-it section + why-it-matters band) | base `#EEE9F6`; peach `#FFD9C9`, sky `#CFE3F7`, mint `#D6EEDC`, butter `#FBEBB8` |
| Canvas dot grid | `#F7F7F8` / `#D4D4D8`, 24px |

**Type** (load all three through `next/font/google` and expose them as CSS variables):
- Young Serif 400 for H1, H2, H3, the lyric line and the big numbers.
- Figtree 400–800 for body and UI.
- Caveat 500–700 for handwritten eyebrows only.

**Radii and shadows:**
- Hero form bar 20px.
- Browser windows 16–18px, with a big soft shadow (`0 24px 48px rgba(27,27,31,.14)`).
- Demo panels 32px.
- Value-prop cards 28px, with `0 1px 2px rgba(27,27,31,.06), 0 12px 32px rgba(27,27,31,.06)`.

**Motion** (keyframes are in the reference `<helmet>`): `fadeup`, `slidein`, `pop`, `bob` (hover) and `jump`, the bar width transition, the sliding segmented pill, `eqb`, `walk`/`hop`, `heart`, and the blinking blank.

**Images** (all already in `public/images/`): `coda.png`, `pippy.png`, `zhorai.png`, `mori-course.png`.

## 7. Technical considerations
- **Design system conflict, decide before building.** `CLAUDE.md` has two rule sets:
  - Tailwind + shadcn (`components/ui`);
  - the Astryx section, which says no raw hex, tokens only, and AppShell for layout.

  The current page already uses `AppShell` and Astryx `TextInput`. Recommendation: keep `AppShell`, and add the palette above as theme tokens (Astryx `theme` / Tailwind theme) rather than hard-coding hex in components. If Astryx components can't express something (the browser frame, the segmented pill), use Tailwind with those tokens. Flag anything that would need a `swizzle`.
- **Suggested components** (in `components/landing/`):
  - `BrowserFrame` (address prop, children);
  - `WaitlistForm` (shared state through `WaitlistProvider`, or a small context);
  - `SongLabTryIt` and `ParentPrompt`;
  - `FeatureRow` (`reverse` prop);
  - `CreateDemo` with `StoryDemo`, `MusicDemo` and `AnimationDemo`;
  - `ZhoraiDemo`, `ShareDemo`;
  - `WhyItMattersBand`, `ValueProps`.
- **Content and data:** put copy, story pages, lyrics, facts, recipients and replies in `lib/data/landing-content.ts`, not in components (CLAUDE.md convention).
- **State:** each demo keeps local state.
  - Clear intervals and timeouts on unmount: the "Let it finish" writer, the music line timer and the share reply timer.
  - Only one "Let it finish" writer may run at a time.
- **SSR:** the page is a client component already. Keep the `Suspense` wrapper around `WaitlistRedirectListener`.
- **COPPA:** the demos send nothing anywhere. The waitlist collects a parent email only, as today.
- **Tests:**
  - Jest unit tests for the Zhorai answer logic and the parent-prompt phase logic.
  - One Playwright e2e test: load `/` → pick a song idea → tap a guess → see the lyric grow → submit the waitlist email (mock the API route).
- Work on a branch and open a PR for Phoebe to review. This is a **milestone** PR (it rebuilds the landing route).

## 8. Success metrics
- The waitlist form is visible above the fold at 1280×800 and 390×844.
- At least one hero-demo interaction per session for a meaningful share of visitors, if analytics are added later.
- The Lighthouse accessibility score for `/` is at least as high as today's.

## 9. Open questions
1. Films aren't built in the product yet. Should the Animation tab say "Coming soon"? (Currently it doesn't.)
2. The story pages, Zhorai facts and share replies are placeholder copy. Final wording?
3. The "→" links in the feature rows currently point to `#join`. Should they go somewhere real (for example `/song-lab`, `/canvas`)?
4. Should the hero demo deep-link into `/song-lab` with the chosen prompt?
