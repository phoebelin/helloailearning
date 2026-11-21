# PRD 0005 — The Canvas (v1)

Build brief for Claude Code. Drop this file in `tasks/` and follow the repo's usual flow:
PRD → task list → implement task by task.

## 1. Context: why this exists

Hello AI Learning is shifting focus. The old pitch was "AI literacy curriculum + K-12
project builder." The new direction:

- **Families make things with AI together** (a song, a story, an animation), then **open
  them up** to see how the AI made them. Nothing is a black box.
- **Two kinds of project, one canvas:**
  - **Make with AI:** use a finished AI to create something (song, story, animation).
  - **Teach an AI:** train a small AI yourself (the existing lessons, starting with Zhorai).
- **It is a building tool, not a course.** No step-by-step lessons for Make projects.
  Learning comes from experimenting with knobs and opening layers.
- **Guidance is for parents.** Zhorai talks to the child by default. Lines meant for the
  parent are clearly marked as such.

**Note on CLAUDE.md principles:** this feature knowingly departs from two of them.
- "Click button, get cool thing is not acceptable." Here the payoff (a finished song)
  comes **first**, and the learning comes after, through the open-it-up layers.
- "On-device by default." Song generation must call a server-side API.

Keep the COPPA principles: no child data to third parties beyond what generation
requires, no accounts or personal data collected, and no voice or camera data leaves
the device.

## 2. Hard constraints

- **Do not change any existing functionality.** The landing page (`app/page.tsx`), courses,
  projects, login and all lesson routes (`app/lessons/*`) must behave exactly as today.
  Do not edit lesson code.
- **New route: `/canvas`.** Later, when accounts exist, the canvas replaces the landing page
  after login. Not part of v1.
- **Desktop first.**
- **No accounts in v1.** One canvas per browser, saved in `localStorage`.

## 3. The canvas

- **Infinite canvas** with a dot-grid background.
- **Pan and zoom** with a mouse or trackpad (drag the background to pan, scroll or pinch to zoom).
- **Cards can be dragged anywhere.** New cards are placed automatically near the last one,
  but users can move them. No "tidy up" feature needed.
- **Persistence:** canvas state (cards, positions, zoom/pan, generated song references) is saved
  to `localStorage` and restored on reload. Keep it behind a small storage module so it
  can move to a backend once accounts exist.
- `@dnd-kit/core` is already installed and can be used for dragging if it fits; otherwise a
  lightweight custom pan/zoom/drag is fine.

## 4. Zhorai onboarding and the menu

From the sketch:

1. **First visit:** an empty canvas. Zhorai (use `public/images/zhorai-character.png`) sits in the
   bottom-right corner with a speech bubble saying "Hi!".
2. Zhorai then **types out** "What would you like to do today?" (a typewriter effect).
3. The **choice cards pop out** above Zhorai (animated). These choice cards **stay on screen**
   in the bottom-right corner afterward. This is the persistent menu.
4. **Create / Teach toggle** on the menu switches which choices appear:
   - **Create:** Create a song (live), Create a story (shown, marked "Coming soon"),
     Create an animation (shown, marked "Coming soon").
   - **Teach:** Teach Zhorai (the existing Zhorai lesson).
5. Returning visitors skip the full greeting: the menu is already there.

## 5. Create a song

### 5.1 Input card
- Choosing "Create a song" places an **input card** on the canvas, titled "Create a song"
  (the title follows whichever option was picked).
- The user can enter **either** a short prompt ("a pop song about trees") **or** their own lyrics.
  Make this a simple toggle or two fields.
- A **Create** button (CTA) starts generation.

### 5.2 Generation (real, not mocked)
- **Two steps, both visible as separate stages** (needed for open-it-up later):
  1. **Lyrics:** if the user gave only a prompt, an LLM writes short, kid-appropriate lyrics with
     section tags (`[verse]`, `[chorus]`). If the user gave lyrics, skip this step.
  2. **Music:** lyrics + style prompt → music API → audio file.
- **Server-side only.** Add API routes (e.g. `app/api/song/lyrics/route.ts`,
  `app/api/song/generate/route.ts`). Keys come from `.env.local` and never reach the client.
- **Follow the TTS route's security pattern** (recent PRs added authentication and rate
  limiting to `app/api/tts`). Reuse `lib/utils/rate-limiter.ts` and `request-validator.ts`.
- **Song length:** target about 60 seconds to keep cost and wait time down.
- **Safety:** moderate the user's prompt and lyrics, and the generated lyrics, before calling
  the music API. Use a moderation endpoint or a simple blocklist plus an LLM check. Children
  are the users.
- **Show progress** while generating (it takes tens of seconds), with friendly copy from Zhorai.
- **Errors:** friendly fallback message, and the input card stays editable so they can retry.

### 5.3 Providers
Build behind a small provider interface (`lib/services/music/…`) so the provider can be swapped:

| Provider | Price (Nov 2026) | Notes |
|---|---|---|
| **ElevenLabs Music** (start here) | $0.15 per minute | Official API. Commercial license on Starter+ plans. Max 5 min. |
| **ACE-Step 1.5 via fal.ai** (second) | $0.0003 per output second | Open source (Apache 2.0), ~8× cheaper, exposes real knobs (BPM, key, seed, steps, guidance). Vocals weaker. |
| MiniMax | — | Skip. Direct music API is closed to new users as of Aug 20, 2026. |

- Start with **ElevenLabs**. Add **ACE-Step** as a second provider behind an env flag so we can
  compare vocal quality with real kids' songs. ACE-Step is the likely long-term choice because
  its parameters map directly onto the open-it-up knobs.
- **Lyrics LLM:** pick a provider whose API returns **per-token probabilities (logprobs)**, because
  a later open-it-up layer will show the AI's next-word guesses. OpenAI's API returns
  `top_logprobs`; confirm whether Claude's API does before choosing. Store the logprobs with
  the lyrics even though v1 doesn't display them.
- Env vars (placeholder names): `ELEVENLABS_API_KEY`, `FAL_KEY`, `LYRICS_LLM_API_KEY`,
  `MUSIC_PROVIDER=elevenlabs|ace-step`.

### 5.4 Song card
- When generation finishes, the input card becomes a **song card**:
  - Title, lyrics preview, a music-note visual, and a **play bar** (play/pause, scrubber).
  - Drawn as a **stack of cards** (offset layers behind it). This is the visual hint that
    there is something underneath to open.
- Two icon buttons beside the card:
  - **Remix** (shuffle icon). **Placeholder in v1:** visible, shows "coming soon". The
    interaction is still being designed.
  - **Lightbulb** (open it up). **Placeholder in v1:** clicking shows a "coming soon" state.
    Layers are designed later (see section 8).
- **Store** for each song: the prompt, the lyrics (+ logprobs if any), the exact style prompt
  sent to the music API, the provider and its parameters (seed etc.), and the audio. The
  open-it-up layers will need all of it.
- **Audio storage in v1:** save audio in the browser (IndexedDB) or keep the provider's URL if it
  is long-lived. Don't build a server storage system yet.

## 6. Teach: Zhorai lesson card

- Choosing "Teach Zhorai" places a **lesson card** on the canvas: title, preview image
  (`public/images/zhorai-course.png`), and progress (read through
  `lib/utils/activity-tracking.ts`, never raw localStorage).
- Clicking the card **expands it in place into a large card**, roughly 80% of the viewport.
  **Not full screen:** the canvas stays visible around it and the card frame stays visible.
- Inside the expanded card, run the **existing lesson unchanged**. Recommended: embed the
  existing route (`/lessons/how-machines-learn`) in an `<iframe>`. No lesson code changes,
  progress keeps working, and the standalone route still works. Hide the lesson's own page
  nav inside the frame only if that can be done without editing lesson code (e.g. a query param
  read by the layout is **not** allowed; if it can't be hidden cleanly, leave it).
- A close button collapses the card back to its normal size on the canvas.
- Only Zhorai in v1. Mori, Pippy and Coda come later.

## 7. Zhorai side panel (parent guidance)

- A **side panel** that opens from Zhorai, styled as a conversation.
- Lines are addressed to the **child by default**. Lines meant for the **parent** are visibly
  different (a label like "For grown-ups" and a different style).
- **v1 content is placeholder.** Hook up a few event-driven lines (e.g. when a song finishes:
  child: "Your song is ready! Want to hear it?"; parent: "Ask: what do you think the AI heard in
  your words?"). Keep the copy in `lib/data/`, not in components.

## 8. Out of scope for v1 (designed later)

- **Open-it-up layers** for the song. Current thinking, for reference only: layers fan out on the
  canvas as connected cards when the lightbulb is tapped. Candidates: Lyrics (next-word guesses,
  "surprise" knob), Recipe (the exact prompt sent, with mood/speed/instrument/voice knobs that
  remake the song for comparison), Sound (the song as numbers), Static (noise → song, labelled as
  an illustration). The knobs live in this flow, not on the input card.
- **Remix** interaction.
- Story and animation generation.
- Mori, Pippy, Coda as Teach cards.
- Accounts, sharing, login replacing the landing page.

## 9. Code conventions (from CLAUDE.md)

- Next.js App Router, `'use client'` for canvas components, state in a React context provider
  (e.g. `lib/context/canvas-context.tsx`).
- Types in `types/canvas.ts`, copy and content in `lib/data/`.
- Reuse `components/ui/` and the Astryx components per CLAUDE.md. Match Zhorai's visual language.
- Components under `components/canvas/`.
- Add unit tests for the storage module and API route validation. Add one Playwright e2e test:
  load `/canvas` → greeting → choose Create a song → input card appears (mock the API routes in
  the test).
- Work on a branch and open a PR. It's a **milestone** PR (new route, server routes, API keys):
  leave it for Phoebe to review and merge.

## 10. Acceptance checklist

- [ ] `/canvas` loads; all existing routes unchanged.
- [ ] Pan, zoom and card dragging work; layout survives a reload.
- [ ] Zhorai greets, types the question, choice cards pop out and stay.
- [ ] Create/Teach toggle swaps the choices; story and animation show "Coming soon".
- [ ] Prompt → lyrics → real song plays on a stacked song card; own-lyrics path works too.
- [ ] Remix and lightbulb show placeholder states.
- [ ] Zhorai lesson card expands to a large in-canvas card running the unchanged lesson.
- [ ] Side panel shows child lines and clearly marked parent lines.
- [ ] API keys only on the server; routes rate-limited and validated; inputs moderated.
