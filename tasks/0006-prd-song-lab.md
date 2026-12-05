# PRD 0006 — Song Lab: "open it up" for AI songs

Build brief for Claude Code. Put this file in `tasks/` and the reference page in `tasks/reference/song-lab-reference.html`, then follow the repo's usual flow: PRD → task list → implement task by task.

**Reference build:** `tasks/reference/song-lab-reference.html` is a working single-file prototype of everything below. Open it in a browser first. Port its behaviour and layout into the app as React components; don't copy its code verbatim (it's a compact sketch, not production code).

---

## 1. What this is and why

Hello AI Learning is a creative studio where a parent and child make things with AI (a song first), then **open them up** to see how the AI made them. This feature is the "open it up" view for songs.

It shows **two lanes** on one board:

- **Making your song (bottom lane):** what happens every time a song is made. Prompt → Lyrics model → Planner → Diffusion model → Decoder → Your song.
- **How the models learned (top lane):** what each model learned *before* any song, by trial and error on examples. Each learning card sits above the making card it trained, joined by a "fixed after learning" arrow.

The key ideas a family should leave with:
1. AI makes things by guessing, one piece at a time or by cleaning up noise in rounds.
2. **Learning changes the model; making a song doesn't.** The models learned once from examples, then their learned settings are fixed. When you make a song, you only steer with settings like Surprise or the dice roll.
3. AI only knows what it learned from its examples (it handles a dog bark badly because it learned from music).

### Product principles (from the founders; keep these)
- **A tool for building, not a course.** No required steps, no lessons for the child. Learning comes from poking things and seeing what changes.
- **Every card is interactive and visual.** A child should be able to *see* and *hear* each step, not just read it.
- **Plain, real terms.** Use real names (language model, planner, audio codes, the grid, diffusion model, decoder, autoencoder) with a one-line plain explanation. Avoid invented cutesy terms ("code piles", "sound stickers").
- **Honest.** Each card states what's simplified (a "More" toggle on each card). Never present an illustration as the model's real internals.
- **Guidance for parents.** Text addresses the child by default; parent-directed lines are clearly marked (future: Zhorai side panel, see PRD 0005).
- **Desktop first.**
- **Do not change existing functionality.** Landing, courses, projects and lesson routes stay exactly as they are.

### Relationship to PRD 0005 (Canvas)
PRD 0005 places a song card on the canvas (`app/canvas`) with a lightbulb ("open it up") button as a placeholder. **This feature is what the lightbulb opens.** Build Song Lab as a standalone route (`/song-lab`) first, so it can be tested on its own. As the last task, wire the canvas song card's lightbulb to open Song Lab for that song, as a large expanded card on the canvas (not full screen), seeded with that song's prompt and data. Read `tasks/tasks-0005-prd-canvas.md` and `app/canvas` first to see how far the canvas is built, and don't change its existing behaviour.

---

## 2. How AI song generation actually works (the ground truth to stay faithful to)

The structure follows **ACE-Step 1.5**, the one major open-source music model with a published design. Closed services (ElevenLabs, Suno) don't publish theirs; never claim the page shows how *they* work.

Sources: [ACE-Step 1.5 paper](https://arxiv.org/abs/2602.00744) · [ACE-Step 1.5 guide](https://github.com/ace-step/ACE-Step-1.5/blob/main/docs/en/Tutorial.md) · [hosted API parameters on fal](https://fal.ai/models/fal-ai/ace-step-1.5/llms.txt)

**Making a song (every time):**
1. **Lyrics.** Written by a language model one token at a time: it scores possible next words, rolls a weighted die (temperature = "Surprise"), repeats. In our product this is a separate language model.
2. **Planner** (a language model, ~1.7B parameters in ACE-Step). With "thinking" on, it:
   - fills in a spec sheet: BPM, key, time signature, duration, language. Fields the user set are kept (as anchors; it samples near them, so 120 may come out 118 or 122); blank fields are guessed by sampling (planner temperature default 0.85);
   - can rewrite the caption into a style description;
   - then writes **audio codes** left to right, ~5 per second, each one of ~64,000 codes. Codes are a rough sketch of melody/rhythm/structure, not sound.
   - With thinking off, there's no spec fill-in and no codes; the diffusion model works from the user's inputs alone.
3. **Diffusion model** (~2B parameter Diffusion Transformer). Starts from random noise (set by the seed) in a compressed latent space ("the grid": 64 numbers per frame, 25 frames per second). Cleans it up in rounds (Turbo model: 8 steps, ignores guidance; Base: ~32–64 steps with guidance). **Every round** it looks at the caption, the lyrics and the codes through cross-attention. This is where words get lined up with the beat ("peeking at the lyrics"). It works on the whole clip at once, not left to right.
4. **Decoder** (the second half of an autoencoder). Unpacks the finished grid into a waveform: 48,000 numbers per second per channel (stereo). Each grid frame becomes 1,920 samples.

**How the models learned (once, before any song):**
1. **Autoencoder first.** Encoder + decoder trained together: squeeze audio into the grid, unpack it, compare with the original, adjust. This defines the grid "language". After training, only the decoder is used for making songs.
2. **Audio codes second.** A tokenizer compresses grids of real songs into 5-per-second codes from a ~64,000-entry codebook. Similar-sounding slices get the same code. Nobody designs what codes mean.
3. **Planner and diffusion model third.** The planner practises guessing the next code of real songs. The diffusion model practises cleaning noisy grids of real songs at every noise level (that's why it can start from pure static later).
4. **The lyrics model** learned separately on large amounts of text.

**Useful facts for explanations:**
- Why start from noise: the model's one skill is "make this grid a bit less noisy"; pure noise is a start it practised on, contains no song (so the prompt decides), and gives variety (different noise → different song).
- Why not left to right for all the sound: far too many pieces; left-to-right can't revise; diffusion is much faster (ACE-Step claims ~15× faster than language-model approaches). ACE-Step uses left-to-right only for the few big decisions (codes).
- The field hasn't settled: music generation uses both approaches; hybrids like ACE-Step are common. It's fine to tell kids experts are still figuring it out.
- "Inference" = running a trained model to get an output. Every song generated is inference. (ACE-Step docs also say the planner "infers" BPM, meaning predicts it.)

---

## 3. Layout

- One horizontally scrollable board with **two lanes** sharing six columns:
  - Column widths about 340 / 310 / 310 / 310 / 310 / 310 px, gap ~96 px.
  - **Top lane** on a dark green band ("How the models learned · Before any song. Trial and error on lots of examples."), learning cards light green.
  - **Bottom lane** on a soft orange band ("Making your song · Every time, in seconds. What the models learned stays fixed."), making cards white.
- **Arrows (SVG overlay, recomputed on resize and when a card changes height):**
  - Bottom lane: black arrows between cards, each carrying a yellow chip naming what passes: *your prompt → lyrics → codes → the grid → sound*.
  - A dashed orange line from the Lyrics card, routed under the lane, into the Diffusion card: "the lyrics, checked every cleanup round".
  - Top lane: an "examples" rail from Example songs into the learning cards.
  - Dotted green arrows from each learning card down to the making card it trained: "fixed after learning" (the autoencoder's says "decoder half, fixed after learning").
- **Column mapping:**

| Col | Top lane (learning) | Bottom lane (making) |
|---|---|---|
| 1 | Example songs | Your prompt |
| 2 | Learning to guess words (badge: trained separately) | Lyrics model |
| 3 | Turning songs into codes (learned 2nd) + Learning to guess codes (learned 3rd), stacked | Planner |
| 4 | Learning to clean up noise (learned 3rd) | Diffusion model |
| 5 | Learning to compress sound (learned 1st) | Decoder |
| 6 | — | Your song |

- Header: title "How a song gets made", **Watch a song get made** (steps through the bottom lane, highlighting each card with a status line and triggering its animation), **Hide/Show how they learned** (collapses the top lane).
- Each making card has a lock icon + **How it learned** button that opens the top lane and scrolls to and highlights its learning card.
- Each card has a **More ▾** toggle for one extra explanation line plus "Simplified: …".

---

## 4. Cards (port behaviour from the reference build)

### Making lane
1. **Your prompt.** A textarea ("Describe the song you want") with example-prompt chips. Below it: "The models picked up: Lyrics about: … · speed: … · mood: … · instrument: …". Changing the prompt updates every card to the right.
2. **Lyrics model.** The lyric being written, with a dashed blank; the top-4 next-word guesses as bars with percentages (including "new line" and "the end"); click a bar to pick; **Let it pick**, **Write the rest** (animated), **Start over**; **Surprise** slider (temperature).
3. **Planner.** A spec sheet (tempo, mood, instrument, key), each tagged **from your prompt** or **guessed**. Then 20 code tiles (two rows of 10), each a mini pitch drawing plus a code number. **Write the tune** (tiles appear one by one), **Hear the tune** (bare melody, highlighting each tile as it plays; tap a tile to hear its slice), **Guess again** (re-samples the guesses and codes).
4. **Diffusion model.** The grid canvas going from static to clean. **Round** slider 0–8. **Listen as it cleans** plays all 8 rounds in sequence while the grid animates: static → wobbly, blurred hint of the tune → muffled with hiss → clean. **Hear round N** plays the current round; **New dice roll** restarts from fresh noise.
5. **Decoder.** The waveform with a **Zoom in** slider down to individual numbers (shown as text at high zoom). **Play decoded** vs **Play the grid without decoding** (raw grid values sent straight to the speaker: a buzz).
6. **Your song.** Lyrics with karaoke highlighting, a progress bar, **Play your song**.

### Learning lane
1. **Example songs.** Four music-app-style song rows: cover art, title, description, two lyric lines; tap the cover to play (or stop), and the current lyric line highlights. Songs: Summer Road (upbeat folk pop, acoustic guitar, warm female vocals), Little Stars (calm piano lullaby), Jump Around (energetic dance pop, synths), Rainy Window (slow minor-key ballad, piano and strings). Lyrics are in the reference build.
2. **Learning to guess words.** Trial-and-error practice on real lyric lines:
   - the line with a blank; the model's top-4 bars, with its guess tagged "its guess";
   - **Check** fills the blank green (right) or red (wrong) and shows a sentence: "✗ Wrong. It guessed *my*, but the real word is *in*. So it adjusts: *in* goes up from 3% to 15%." The old bar shows as a dashed outline behind the new one;
   - before any practice, say all guesses are equal, so it's just picking one;
   - score: the last 10 tries as ✓/✗ dots plus "N of 10 right";
   - **Next try**, **Practise ×20**, **Reset**.
   - The model is a real counting model, so the learning is genuine.
3. **Turning songs into codes.** A song cut into 20 slice tiles (waveform squiggles). **Give each slice a code**: same-sounding slices get the same number and colour; tap one to hear it and highlight its twins.
4. **Learning to guess codes.** The same practice component as words, with code tiles instead of words.
5. **Learning to clean up noise.** A step row (Real → Add noise → It cleans → Compare → Adjust) that lights up during practice; three panels (Real, Noise added, Its cleanup) with mistakes outlined in red; **Noise to add** slider; "Matches the real one: N%" meter; **Practise once / ×100 / Reset**.
6. **Learning to compress sound.** Original (grey) vs its copy (green), with the difference shaded red; a "Copy matches: N%" meter; **Practise once / ×100 / Reset**; **Hear original** / **Hear its copy**; **Try a dog bark** (the copy stays poor: it never practised on barks).

---

## 5. Architecture

- **Route:** `app/song-lab/page.tsx` (client component). Later embedded from the canvas lightbulb (PRD 0005).
- **Components:** `components/song-lab/`
  - `SongLabBoard` (grid, bands, lanes, wire overlay)
  - one component per card
  - shared `ModelCard` shell (kicker, badge, title, body, More toggle, lock button)
  - `PracticeTrainer` (generic, used for words and codes)
  - `Wires` (SVG overlay measuring card rects with ResizeObserver)
- **State:** `lib/context/song-lab-context.tsx` holding prompt, parsed intent, lyric tokens, spec, codes, seed, cleanup round. Derived values via selectors. The learning-lane toys keep their own local state.
- **Engines in `lib/song-lab/`, pure functions with unit tests:**
  - `lyrics-model.ts`: next-word scores, softmax with temperature, sampling
  - `prompt-reader.ts`: toy topic, speed, mood and instrument detection
  - `planner.ts`: spec guesses, next-code options, code sampling, codes to notes
  - `synth.ts`: Web Audio synthesis; blur, detune and noise for cleanup rounds; bark
  - `trainer.ts`: counting model for the practice cards
  - `grid.ts`: grid values per round
- **Audio:** one shared AudioContext created on first user gesture; one playing source at a time; a stop/playback token so animations stop when audio is replaced.
- Copy in `lib/data/song-lab-copy.ts`, not inline in components. Types in `types/song-lab.ts`.
- Follow CLAUDE.md conventions (Next.js App Router, `components/ui/`, design tokens). Match the reference build's look: Fredoka + Inter, tomato orange `#ff5a36` making lane, chalkboard green `#1f5c4a` learning lane, butter `#ffd84d` arrow chips. Support light and dark themes.
- Accessibility: all controls are buttons or labelled inputs, with visible focus and 44 px targets where possible, and `prefers-reduced-motion` skips animations.

---

## 6. Phases

**Phase 1 — Port the reference (everything simulated, no API keys).** Build all 12 cards as in the reference build, in-browser, no server calls. Label every simplification under "More".

**Phase 2 — Real audio files.** Replace the synthesizer for the example songs (and the four example prompts' "Your song") with real tracks:
- Generate them with **ACE-Step 1.5** (via fal: about $0.0003 per second of audio), so the page shows the kind of song the model it explains actually makes. The founders generate and add the files; you build the loading.
- Files go in `public/audio/song-lab/`, about 20–30 s, MP3 128 kbps. Keep the synthesizer as the fallback for any prompt without a file, and label which is which.
- Use the descriptions and lyrics on the cards as the generation captions and lyrics.

**Phase 3 — Real models (decision needed before starting).**
- **Lyrics:** a live language model whose API returns **per-token probabilities** (logprobs), so the next-word bars are real. OpenAI returns `top_logprobs`; confirm whether the chosen provider does before picking.
- **Music:** recommended direction is **self-hosting ACE-Step**, so every layer is real for the child's own song (planner spec, actual codes, actual intermediate rounds decoded to audio). Alternatives: hosted ACE-Step (final audio only) or ElevenLabs (better vocals, but internals undisclosed, so the open-it-up layers must then say "how a model like this works").
- **Server-side only.** API routes, keys in `.env.local`, rate limiting and validation reusing the TTS route's pattern (`lib/utils/rate-limiter.ts`, `request-validator.ts`).
- **Safety:** moderate the prompt and generated lyrics; prevent personal details in prompts (COPPA). Kids are the users.
- Do **not** start Phase 3 without the founders' go-ahead; it involves cost, GPUs and a legal review.

---

## 7. Out of scope for now
- Remix (idea on file: start diffusion from the existing song plus some noise, instead of pure noise; a little noise gives a close variation, a lot gives a different take).
- Zhorai side panel and parent conversation cards (PRD 0005).
- Story and animation projects.
- Mobile layout (desktop first; the board scrolls sideways).

---

## 8. Acceptance checklist
- [ ] `/song-lab` loads; no existing route changes.
- [ ] Both lanes render with arrows, chips, drops and the lyrics route; arrows stay attached when cards grow or the window resizes.
- [ ] Typing a prompt updates the "picked up" line, lyrics, planner spec (with from-your-prompt/guessed tags), codes, grid, waveform and song.
- [ ] Lyrics: bars, picking, Let it pick, Write the rest, Start over and Surprise all work.
- [ ] Planner: Write the tune animates; Hear the tune highlights tiles; tapping a tile plays its slice; Guess again re-samples.
- [ ] Diffusion: rounds are audibly different (static → wobbly/blurred → muffled → clean); Listen as it cleans syncs sound and grid.
- [ ] Decoder: zoom shows numbers; decoded and undecoded playback both work.
- [ ] Example songs play with lyric highlighting.
- [ ] Practice cards show its guess, check, ✓/✗, the old-bar outline and last-10 dots; ×20 and Reset work.
- [ ] Noise-cleanup and compression cards show red mistakes and a match meter that rises with practice; original/copy audio and the dog bark work.
- [ ] Watch a song get made steps through all six making cards.
- [ ] Hide/Show how they learned works; How it learned jumps to the right card.
- [ ] Every card's More states what's simplified.
- [ ] Unit tests for the engines in `lib/song-lab/`; one Playwright e2e (load → type prompt → write lyrics → play song).
- [ ] Work on a branch; open a PR for Phoebe to review (milestone PR).

## 9. Open questions for the founders
1. Age range the copy should target (currently written for a parent reading along with a younger child).
2. Phase 3 music provider: self-hosted ACE-Step (fully real layers) vs ElevenLabs (better vocals, illustrated layers).
3. Lyrics provider, which depends on getting word probabilities.
4. Whether to add the "blanks to words" diffusion-language-model mini demo beside the diffusion card (shows left-to-right vs all-at-once side by side).
