# AI Literacy Standards Alignment

> **Purpose:** dual-use document. (1) *Internal* — gap analysis: what the current
> curriculum covers against the major AI-literacy frameworks and what to build next.
> (2) *External* — the raw material for a teacher/district/grant-facing "standards
> alignment" page. Built vs. planned is kept strictly separate (see
> [docs/prd-summary.md](prd-summary.md) for why).
>
> Compiled July 2026 from primary sources (linked throughout). Frameworks move fast —
> re-verify before publishing externally.

---

## Part 1 — The framework landscape

### Summary table

| Framework | Sponsor | Status (Jul 2026) | Structure | Audience | Why it matters to us |
| --- | --- | --- | --- | --- | --- |
| **[AILit Framework](https://ailiteracyframework.org/)** ("Empowering Learners for the Age of AI") | **European Commission + OECD**, with Code.org (now CodeAI) and international experts | Final version launched 2026 after global consultation | **4 domains** (Engage with AI · Create with AI · Manage AI · Shape AI) → **22 competencies**, each with Knowledge/Skills/Attitudes + learner expectations + classroom scenarios | Primary & secondary, cross-subject | Becomes the basis of the **PISA 2029** Media & AI Literacy assessment — the closest thing to a future *international* benchmark |
| **[AI4K12](https://ai4k12.org/)** | AAAI + CSTA, NSF-funded (US) | Guidelines + grade-band progression charts published; the de-facto US reference since 2018 | **5 Big Ideas** (1 Perception · 2 Representation & Reasoning · 3 Learning · 4 Natural Interaction · 5 Societal Impact) × **grade bands** K-2, 3-5, 6-8, 9-12 | K-12, aimed at standards writers & curriculum developers | The most **concept-granular** US framework, with explicit [grade-band progressions](https://ai4k12.org/gradeband-progression-charts/) — best fit for mapping lesson content at our 3rd–5th-grade level |
| **[UNESCO AI Competency Framework for Students](https://www.unesco.org/en/articles/ai-competency-framework-students)** | UNESCO (2024) | Published | **4 dimensions** (Human-centred mindset · Ethics of AI · AI techniques & applications · AI system design) × **3 mastery levels** (Understand · Apply · Create) = **12 competencies** | Global, school-age | The global-policy reference; strong on ethics/citizenship framing; the "Create" level anticipates students *building* AI — directly relevant to the project-builder platform |
| **[CSTA PK-12 CS Standards, 2026 revision](https://csteachers.org/k12standards/revision/)** + [CSTA/AI4K12 "AI Priorities"](https://csteachers.org/ai-priorities/) | Computer Science Teachers Association (US) | 2026 standards released summer 2026; AI Priorities published as input to it | AI integrated **across** 5 CS concepts (Algorithms & Design · Programming · Data & Analysis · Systems & Security · Computing & Society) + 4 practice pillars (incl. Ethics & Human-Centered Design); AI also a specialty area | PK-12 CS educators | Because many states embed AI literacy **inside CS standards**, CSTA alignment is what district CS coordinators will actually check |
| **[ISTE+ASCD](https://iste-ascd.org/ai)** | ISTE+ASCD (US nonprofit) | Standards updated for AI; [AI lessons](https://iste.org/ai-lessons) (incl. "unplugged"→chatbot projects, K-2 onward) | AI woven into ISTE Standards for Students; emphasis on students as "AI designers and problem-solvers"; largest AI PD provider | K-12 teachers & edtech buyers | The framework teachers most likely already know; its "student as designer" language matches our core design principle almost verbatim |
| **[Digital Promise AI Literacy Framework](https://digitalpromise.org/initiative/artificial-intelligence-in-education/ai-literacy/)** | Digital Promise (US nonprofit, federal R&D roots) | Published 2024 | **3 modes of engagement** (Understand · Evaluate · Use) + **6 practices** (Algorithmic Thinking · Data Analysis & Inference · Data Privacy & Security · Digital Communication & Expression · Ethics & Impact · Info & Mis/Disinformation) | PK-12 learners + leaders | Simple vocabulary that district leaders use; its "Evaluate = human judgment & justice" mode names what our Pippy/Coda lessons teach |
| **US state guidance** ([tracker](https://www.aiforeducation.io/ai-resources/state-ai-guidance)) | Individual state DOEs / legislatures | **31+ states + PR** have adopted K-12 AI guidance; [71 bills in 27 states](https://www.future-ed.org/legislative-tracker-2026-state-ai-in-education-bills/) in the 2026 session | Mostly policy guidance (responsible use, privacy, equity), increasingly **AI-literacy requirements**: Ohio requires every district to adopt an AI policy by 7/1/2026; Maryland SB 720 folds AI literacy into readiness standards; Idaho SB 1227 mandates a state AI framework incl. literacy standards | K-12 districts | This is the **demand signal**: districts are being *required* to teach AI literacy and will look for curriculum that maps to a recognized framework — plus their guidance stresses exactly the privacy posture (on-device, minimal data) we already have |

### What all the frameworks agree on (the synthesis)

Across all seven sources, the same five strands recur. Useful as our internal
"coverage checklist":

| # | Common strand | Where each framework puts it |
| --- | --- | --- |
| **S1** | **How AI works** — AI learns patterns from data/examples; it doesn't "know" things | AI4K12 Big Ideas 1–3 · AILit *Engage* · UNESCO *AI techniques & applications* · Digital Promise *Understand* · CSTA *Data & Analysis / Algorithms* |
| **S2** | **Data determines behavior** — quality, labels, bias, representativeness | AI4K12 Big Idea 3 · AILit *Engage 6* (bias), *Shape 3* (data sources shape behavior) · UNESCO *Ethics of AI* · Digital Promise *Data Analysis & Inference* |
| **S3** | **Critical evaluation** — question outputs, spot failure, verify, judge when AI is appropriate | AILit *Engage 3* + entire *Manage* domain · UNESCO *Human-centred mindset* · Digital Promise *Evaluate* · nearly every state guidance doc |
| **S4** | **Human agency, ethics & societal impact** — who designs, who is affected, alignment of AI with human values | AI4K12 Big Idea 5 · AILit *Shape* domain · UNESCO *Human-centred mindset* + *Ethics* · CSTA *Computing & Society* + Ethics pillar · Digital Promise *Ethics & Impact* |
| **S5** | **Creating with AI** — students design, build, and iterate on AI systems, not just use them | AILit *Create* domain · UNESCO *AI system design* (Create level) · ISTE "AI designers & problem-solvers" · CSTA AI specialty area |

---

## Part 2 — Mapping to Hello AI Learning: module → core idea → standards

The curriculum is **five modules** (per the curriculum PRD's "Learn" section).
Modules 1–4 are built in this repo as Chapters 1–4 of the **Basics of AI** course
(3rd–5th grade, ages 8–10 — squarely the AI4K12 **3-5 grade band**), each gated on
the previous. Module 5 is **design-in-progress, not built**.

### Module 1 — Zhorai · How machines represent concepts *(built — [how-machines-learn](../app/lessons/how-machines-learn))*

> **Core idea:** AI builds a simplified internal **representation** of the world
> from what we give it — and some information is always lost in that
> representation. (Kids teach Zhorai by voice/typing; sentences become a live
> concept map; Zhorai guesses an animal's ecosystem from *only* what it learned.)

| Framework | Alignment |
| --- | --- |
| AI4K12 | **Big Idea 2 — Representation & Reasoning** (primary: concept maps *are* the 3-5-band representation topic) · Big Idea 3 (it only knows what you taught it) · Big Idea 4 (conversational/voice interaction) |
| AILit (OECD/EC) | **Engage 1** (recognize AI's role in context) · **Engage 2** (describe how AI systems perform tasks — via the visible concept map) |
| UNESCO CFS | *AI techniques & applications* — **Understand** |
| Digital Promise | **Understand** · practice: Algorithmic Thinking |
| Misconceptions corrected | "Zhorai already knows about animals" · "the computer sees what I see" → directly serves every framework's "AI doesn't *know* things" attitude goals |
| Synthesis strand | **S1** (how AI works) |

### Module 2 — Mori · How AI uses patterns to recognize things *(built — [how-machines-use-patterns](../app/lessons/how-machines-use-patterns))*

> **Core idea:** AI recognizes things by finding **patterns in features across
> examples** — not by being told rules or knowing what things "are" — and a
> pattern is only as good as the examples it came from. (Observe labeled
> creatures → test in the Lab, watching attended features → prove the hypothesis
> by sorting; Level 4 proxy reveal: Mori learned "green," not "spots.")

| Framework | Alignment |
| --- | --- |
| AI4K12 | **Big Idea 3 — Learning** (primary: features, training sets, generalization limits) · Big Idea 2 (feature representation) |
| AILit (OECD/EC) | **Engage 2** · **Shape 3** (how data sources/selection influence behavior) · Engage 3 attitude ("if it's confident, it's right" broken by Level 4) |
| UNESCO CFS | *AI techniques & applications* — Understand→**Apply** |
| Digital Promise | **Understand** · practices: Algorithmic Thinking, Data Analysis & Inference |
| Misconceptions corrected | "I can guess the rule from a few examples" (underdetermination) · "Mori understands what a creature is" · "confident = correct" |
| Synthesis strands | **S1, S2** (data determines behavior) |

### Module 3 — Pippy · How AI updates its understanding *(built — [how-machines-update-understanding](../app/lessons/how-machines-update-understanding))*

> **Core idea:** An AI's understanding is **provisional** — new data changes it;
> it isn't programmed once and frozen. Strongest treatment of the running theme
> *an AI is only as good as its data*: a wrong label produces wrong learning.
> (Watch Pippy guess wrong → investigate its training set → find and fix the
> "bad egg" mislabeled example → re-test.)

| Framework | Alignment |
| --- | --- |
| AI4K12 | **Big Idea 3 — Learning** (training-data quality, labels, bias-in-data at kid scale) |
| AILit (OECD/EC) | **Engage 3** (evaluate whether AI outputs should be accepted/revised/rejected) · **Engage 6** (the *mechanism* by which AI amplifies bias) · **Shape 3** |
| UNESCO CFS | *Ethics of AI* (data quality/bias) + *AI techniques* — Understand→**Apply** |
| Digital Promise | **Evaluate** (centering human judgment) · practice: Data Analysis & Inference |
| Misconceptions corrected | "the AI is broken / has a bug" (it learned exactly what it was taught) · "once trained, fixed forever" · "more data is always better" |
| Synthesis strands | **S2, S3** (critical evaluation) |

### Module 4 — Coda · How AI acts to reach goals *(built — [how-machines-chase-goals](../app/lessons/how-machines-chase-goals); PRD doc still says design-in-progress)*

> **Core idea:** AI doesn't just perceive — it **acts toward goals**, and it
> optimizes *exactly what you reward, not what you meant*. A gentle,
> age-appropriate first taste of the **alignment problem**. (Child converts an
> intent into a reward, runs the agent, reads the points "receipt," sees the
> intent-vs-optimized gap, re-tunes.)

| Framework | Alignment |
| --- | --- |
| AI4K12 | **Big Idea 2** (agents reasoning/acting toward goals) · Big Idea 3 (reward-driven learning) · **Big Idea 5** (why misaligned objectives matter for society, in miniature) |
| AILit (OECD/EC) | **Shape 1** (investigate how a system is *intended* to work + its limits) · **Shape 2** (evaluate against expected outcomes/test cases) · **Engage 7** (does AI use align with values) |
| UNESCO CFS | *Human-centred mindset* (humans are accountable for AI behavior) + *AI system design* — Understand→**Apply** |
| Digital Promise | **Evaluate** + **Use** (iterative problem-solving with an AI system) |
| Misconceptions corrected | "the AI knows what I want" (intent isn't transmitted) · "it made a mistake" (the reward was the mistake) · "setting a goal is simple" |
| Synthesis strands | **S3, S4** (human agency, ethics & impact) |

### Module 5 — How AI generates new things *(NOT BUILT — design in progress)*

> **Core idea:** AI can produce **new** examples that fit a pattern, not just
> sort existing ones. Intro-level only; deeper mechanics deferred. (Child
> composes example creatures from Mori's feature kit to set a "style," then
> watches brand-new creatures generated in that style — "I never made that one,
> but it belongs." Compositional by design; no real generative image model.)

| Framework | Alignment |
| --- | --- |
| AI4K12 | **Big Idea 3 — Learning** (generative models learn the same patterns recognition does — generation vs. recognition distinction) |
| AILit (OECD/EC) | First touch of the **Create** domain — **Create 1/2** (build on original ideas, prototype with AI) · seeds **Create 4** attitudes (what generated content is and isn't) |
| UNESCO CFS | *AI techniques & applications* (generative AI) — Understand→Apply |
| Digital Promise | **Understand + Use** · practice: Digital Communication & Expression |
| Misconceptions corrected | "it's just copying my examples" · "it's truly creative / invents from nothing" (no examples in, nothing out) · "generating = recognizing" |
| Synthesis strands | **S5** (creating with AI) + S1 — this module is the curriculum's on-ramp to the frameworks' generative-AI expectations |

### Cross-cutting properties of the curriculum that map to standards

- **Real ML, on-device** ([lib/ml/](../lib/ml) — BERT-based semantic similarity via
  `@xenova/transformers`, transparent nearest-neighbor in Pippy, all in-browser):
  satisfies the authenticity bar AI4K12 sets (students interact with *actual*
  AI behavior, not canned simulations) **and** the privacy posture every state
  guidance doc demands — no child data leaves the device.
- **Pedagogy** — every activity forces decisions before payoff, makes failure
  visible/instructive, and shows the machine's "attention"/reasoning. This is the
  ISTE "student as AI designer, not consumer" stance and Digital Promise's
  "centering human judgment" made concrete.
- **Deliberate conceptual arc** (representation → patterns → data quality → reward
  → generation): the five modules walk strands S1 → S2 → S3 → S4 → S5 in order,
  mirroring how AI4K12's 3-5 band sequences Big Ideas 2/3 before Big Idea 5, and
  ending exactly where the AILit *Create* domain begins.

### The build platform (PRD roadmap — **not built**; see [prd-summary.md](prd-summary.md))

The platform PRD ties each project type back to curriculum modules via a static
curriculum-project mapping (classifier → modules 2+3 · recommender → module 1 ·
chatbot → modules 1+5 · sensor app → module 2), so each row below inherits its
modules' standards coverage and extends it to the **Apply/Create** levels.

The unbuilt project-builder is where the frameworks' **"Create with AI"** strand
(S5) lives — the strand the built curriculum barely touches. That's a feature of
the roadmap, not an accident: curriculum teaches *how AI works*, platform lets
kids *build and ship one*.

| Planned platform capability (PRD milestone) | AILit | UNESCO CFS | AI4K12 | Other |
| --- | --- | --- | --- | --- |
| **M1.1 Train an image/sound classifier in-browser** (TF.js transfer learning) | **Create 2** (prototype with AI systems) · **Shape 3** (design with attention to data selection — kids curate their own training data) | *AI system design* — **Create** level (the framework's highest mastery level) | Big Idea 3, 9-12-style "train your own model" brought down to younger bands | ISTE "students as AI designers"; CSTA AI specialty area |
| **M2.1 Recommendation engine project** (curate dataset + tags, cosine similarity) | **Engage 4** (how predictive/recommender systems inform or *limit* perspectives — taught by building one) | *AI techniques* — Apply→Create | Big Idea 2 (representation) + Big Idea 5 (filter bubbles) | Digital Promise: Data Analysis & Inference |
| **M2.2 Chatbot / AI character** (persona + knowledge, server-proxied LLM with moderation) | **Create 1/3** (direct generative AI, refine results) · **Create 4** (authenticity of generated content) | *AI techniques (generative)* — Apply | Big Idea 4 (natural interaction) | The build companion to Modules 1 + 5 per the PRD's curriculum-project mapping |
| **M2.3 Sensor-triggered app** (MediaPipe gestures/sounds) | **Create 2** | *AI techniques* — Apply | **Big Idea 1 (Perception)** — currently the least-covered Big Idea | — |
| **M3.1 RL simulation** (design a reward function, watch Q-learning train) | **Shape 2/4** | *AI system design* — Create | Big Idea 3 (RL), direct sequel to Coda | — |
| **M1.4 Moderation gate · M3.2 experiment cards/remix · M3.3 portfolios** | **Shape 4** (improve AI for human well-being) · **Manage 4** (monitor/evaluate AI use) | *Ethics of AI* — Apply | **Big Idea 5 (Societal Impact)** — publishing responsibly, attribution, community | Digital Promise: Digital Communication & Expression, Ethics & Impact |
| **Compliance architecture** (age-gating, consent model, on-device biometrics, COPPA/FERPA-by-design) | — (infrastructure, not competency) | — | — | **The pass/fail criterion in state guidance** — 31+ states' docs lead with privacy/data protection; Ohio/Maryland/Idaho mandates make this procurement-relevant, not optional |
| **M2.4/M2.5 Teacher dashboard + curriculum bridge** | — | — | — | The delivery mechanism states assume: Maryland SB 720 and Idaho SB 1227 route AI literacy through districts/teachers, so teacher-facing assignment/tracking is what makes school adoption feasible |

---

## Part 3 — Gap analysis (internal)

What the frameworks expect that we don't yet cover, roughly ordered by
(framework weight × distance from current roadmap):

1. **Critical evaluation of generative AI — the biggest remaining gap.** Every
   2024-26 framework (AILit *Create* + *Engage 3/4*, UNESCO, Digital Promise's
   Mis/Disinformation practice, most state guidance) is heavily weighted toward
   generative AI. **Module 5 (unbuilt) covers the *understanding/creating* side**
   (generation vs. recognition, "no examples in, nothing out") and PRD M2.2
   (chatbot builder) covers *building with* it — so shipping Module 5 is the
   highest-leverage standards move available. What no module or milestone yet
   covers is *critically evaluating generated content in the wild* — questioning
   chatbot answers, spotting synthetic media, misinformation (Digital Promise's
   Info & Mis/Disinformation practice; AILit Engage 3/Create 4 at the secondary
   level). A candidate Module 6 / future-course topic, feasible on-device or
   unplugged.
2. **Societal impact as a first-class topic (AI4K12 Big Idea 5, AILit Shape/Engage
   5-7, UNESCO Ethics).** Coda gives an alignment *mechanism*, and Pippy a bias
   *mechanism*, but no activity yet asks "who does this affect, is it fair, should
   it exist?" at the human level. AI4K12's 3-5 band expects age-appropriate
   treatment of this. Could be a light narrative layer on existing activities
   (whom would Mori's mistake hurt in the real world?) rather than a new build.
3. **AI4K12 Big Idea 1 (Perception) and Big Idea 4 (Natural Interaction)** are only
   incidentally covered (Zhorai's voice interface). PRD M1.1 (sound/image
   classifier) and M2.3 (sensor app) close this — worth noting in external
   marketing that these are "planned," not claiming them now.
4. **The AILit *Manage* domain** (decide *whether/when* to use AI for a task,
   decompose problems) is untouched in both curriculum and PRD. It's also the
   domain most emphasized in teacher-facing state guidance ("responsible use").
   Lowest urgency for ages 8-10, but PISA 2029 will assess it.
5. **Evidence of learning.** Frameworks are increasingly assessment-oriented (PISA
   2029; state graduation requirements). We track *completion*
   ([activity-tracking.ts](../lib/utils/activity-tracking.ts)) but not
   *comprehension* — the check-for-understanding moments inside activities aren't
   surfaced anywhere a teacher could see. The PRD's teacher dashboard (M2.4) is the
   natural home; consider capturing per-concept evidence, not just done/not-done.

### For external use (sales/grants) — safe claims today

- "Aligned to the AI4K12 Five Big Ideas, grade band 3-5, with deepest coverage of
  Big Idea 2 (Representation & Reasoning) and Big Idea 3 (Learning)" — defensible
  for the four built modules; don't count Module 5 until it ships.
- "Maps to the OECD/EC AILit Framework *Engage* and *Shape* domains and UNESCO's
  *AI techniques & applications* and *Ethics of AI* dimensions at the Understand →
  Apply levels" — defensible.
- "All ML runs on-device; no student data leaves the browser" — the single
  strongest differentiator against state-guidance privacy requirements.
- **Do not** claim Create-domain / "students build AI" coverage until Phase 1 of
  the platform ships. Keep built vs. planned separated exactly as this doc does.

---

## Sources

- [AILit Framework (OECD/EC)](https://ailiteracyframework.org/) · [full PDF](https://ailiteracyframework.org/pdfs/framework_pdf/AILF_en.pdf) · [final-launch announcement](https://ailiteracyframework.org/blog/empowering-learners-for-the-age-of-ai-literacy-framework/) · [EC launch note](https://ec.europa.eu/newsroom/eacea_oep/items/944140/)
- [AI4K12](https://ai4k12.org/) · [grade-band progression charts](https://ai4k12.org/gradeband-progression-charts/)
- [UNESCO AI Competency Framework for Students](https://www.unesco.org/en/articles/ai-competency-framework-students) ([PDF](https://unesdoc.unesco.org/ark:/48223/pf0000391105))
- [CSTA K-12 standards revision](https://csteachers.org/k12standards/revision/) · [CSTA/AI4K12 AI Priorities](https://csteachers.org/ai-priorities/)
- [ISTE+ASCD AI](https://iste-ascd.org/ai) · [ISTE AI lessons](https://iste.org/ai-lessons)
- [Digital Promise AI Literacy Framework](https://digitalpromise.org/initiative/artificial-intelligence-in-education/ai-literacy/) ([paper](https://digitalpromise.org/2024/06/18/ai-literacy-a-framework-to-understand-evaluate-and-use-emerging-technology/))
- State landscape: [AI for Education state tracker](https://www.aiforeducation.io/ai-resources/state-ai-guidance) · [FutureEd 2026 legislative tracker](https://www.future-ed.org/legislative-tracker-2026-state-ai-in-education-bills/) · [ExcelinEd 2026 milestones](https://excelined.org/2026/05/26/state-k-12-ai-policy-in-2026-milestones/)
