/**
 * Landing page (PRD 0007, "Kitchen Table v4") copy and demo content.
 * Ported from tasks/reference/landing-page-reference.dc.html. Components read
 * everything from here; nothing user-facing is hard-coded in them.
 *
 * Placeholder copy (story pages, Zhorai facts, share replies) is flagged as an
 * open question in PRD 0007 §9.
 */

import { EXAMPLE_PROMPTS } from '@/lib/data/song-lab-data';
import type { MindmapData } from '@/types/activity';

export const NAV_WORDMARK = 'AI Learning for Kids';

/** `#hash` links are landing page sections; `/path` links are pages, shown on phones too. */
export const NAV_LINKS = [
  { label: 'How it works', href: '#features' },
  { label: 'Why it matters', href: '#impact' },
  { label: 'Pricing', href: '/pricing' },
] as const;

/**
 * Hidden "website" field on waitlist forms. People never see it; bots that
 * fill every input do, and /api/waitlist quietly drops those signups.
 */
export const HONEYPOT_FIELD = 'website';

export const WAITLIST_COPY = {
  label: 'Parent email',
  placeholder: 'Parent email',
  button: 'Join the waitlist',
  submitting: 'Joining…',
  success: "You're on the list. See you at the table.",
  smallPrint: "Free for your family's first projects · For parents and guardians",
  privacyLabel: 'Privacy policy',
  privacyHref: '/privacy',
  emptyError: 'Please enter your email',
  fallbackError: 'Something went wrong. Please try again.',
} as const;

export const HERO_COPY = {
  eyebrow: 'for parents & kids, side by side',
  titleLead: "The AI project you'll actually do ",
  titleHighlight: 'together.',
  subhead: 'Make a song, a story or a film with your kid. Then explore how the AI created it together.',
} as const;

// ---------------------------------------------------------------------------
// Try it (Song Lab lyrics demo)
// ---------------------------------------------------------------------------

export const TRY_IT_COPY = {
  sectionLabel: 'Try Song Lab',
  address: 'ailearningforkids.com/canvas/biscuits-big-day',
  kidLabel: "your kid's screen",
  parentLabel: 'your phone',
  pickIdea: '1. Pick a song idea',
  guessesLead: "2. The AI's guesses for the next word.",
  guessesTap: 'Tap one.',
  ended: 'It guessed “the end.”',
  letItFinish: 'Let it finish',
  writing: 'Writing…',
  startOver: 'Start over',
  caption: "That's how AI writes: one guess at a time. In the app, you can open up every step of the song.",
  askThemNow: 'Ask them now',
  askedIt: 'Asked it',
  askedDone: 'Nice. Keep going',
} as const;

/** The three hero prompt chips: dog / ocean / birthday party. */
export const TRY_IT_PROMPTS = EXAMPLE_PROMPTS.slice(0, 3);

/** Writer speed for "Let it finish", in ms per token. */
export const WRITE_INTERVAL_MS = 320;

/** Labels the guess bars use for the two special tokens. */
export const NEW_LINE_LABEL = 'new line';
export const END_LABEL = 'the end';

export const PARENT_PROMPTS = {
  start: {
    question: '“Which word do you think it\'ll guess first?”',
    hint: 'Let them guess before they look at the bars.',
  },
  /** `{word}` is replaced with the model's current top guess. */
  writing: {
    question: '“Why do you think “{word}” is its top guess?”',
    hint: 'It only knows what usually came next in the songs it learned from.',
  },
  ended: {
    question: '“Is that what you would have written? What would you change?”',
    hint: 'Try Start over. Same prompt, different song.',
  },
} as const;

// ---------------------------------------------------------------------------
// Feature rows
// ---------------------------------------------------------------------------

export const FEATURE_ROWS = {
  create: {
    kicker: '01 · Create with AI',
    title: "Stories, songs and films they'll want to show off.",
    body: 'Your kid brings the idea. The AI helps make it real in a minute, so the fun comes first.',
    link: { label: 'See what families make →', href: '#join' },
    address: 'ailearningforkids.com/create',
  },
  learn: {
    kicker: '02 · Learn how AI works',
    title: "Open it up and see what's really inside.",
    body: 'Teach an AI, then look inside its mind. Kids discover for themselves that AI only knows what it was taught.',
    link: { label: 'Meet Zhorai →', href: '#join' },
    address: 'ailearningforkids.com/teach-zhorai',
  },
  share: {
    kicker: '03 · Share with family & friends',
    title: 'Made for grandma. Built to be opened.',
    body: 'Every creation can be shared, and every one opens up to show how it was made, so the next family wants to make their own.',
    link: { label: 'How sharing works →', href: '#join' },
    address: 'ailearningforkids.com/share',
  },
} as const;

export type CreateTab = 'story' | 'music' | 'anim';
export const CREATE_TABS: { id: CreateTab; label: string }[] = [
  { id: 'story', label: 'Story' },
  { id: 'music', label: 'Music' },
  { id: 'anim', label: 'Animation' },
];
export const DEFAULT_CREATE_TAB: CreateTab = 'music';

export const STORY_PAGES = [
  { img: '/images/pippy.png', alt: 'Pippy holding a map', text: 'Pippy found a crumpled map under the couch.' },
  { img: '/images/coda.png', alt: 'Coda by a tall tree', text: 'The map led to the tallest tree in the park, where Coda was humming.' },
  { img: '/images/zhorai.png', alt: 'Zhorai with a picnic', text: 'At the very top, Zhorai was waiting with a picnic. The end.' },
];
export const STORY_COPY = { back: '← Back', next: 'Next page →', again: 'Start again', pageOf: (n: number, total: number) => `Page ${n} of ${total}` };

export const SONG = {
  title: "Biscuit's Big Day",
  subtitle: 'a happy song about my dog',
  byline: 'Song · by Loretta & Mom',
  lines: ['My dog runs in the park', 'My puppy barks at me', 'Oh my best friend', 'Little dog loves to play'],
  lineMs: 1400,
  /** Equalizer bar heights (%), 24 bars. */
  eq: [40, 70, 55, 90, 62, 34, 78, 96, 50, 66, 42, 84, 58, 72, 46, 88, 64, 38, 80, 52, 92, 44, 70, 56],
  play: 'Play song',
  pause: 'Pause song',
};

export const ANIMATION_COPY = {
  img: '/images/mori-course.png',
  alt: 'Mori walking across the scene',
  play: 'Play the film',
  pause: 'Pause',
  caption: 'A film is just lots of pictures in a row. Open it up to see each one.',
  /** Mori's left offset in each of the 6 filmstrip frames. */
  frames: ['4%', '18%', '32%', '46%', '60%', '72%'],
};

/**
 * The Learn row shows the real Zhorai "teach me" screen (components/activity/
 * sentence-input-step.tsx) as it looks once a kid has added a few sentences;
 * "Show Zhorai's brain" opens the mind map below them. The mind map is drawn by the activity's own
 * MindmapVisualization, from the nodes below: dolphins in the middle, what
 * Zhorai learned around it, each tied to the sentence that taught it.
 */
const ZHORAI_SENTENCES = [
  'Dolphins live in the ocean.',
  'Dolphins eat fish.',
  'Dolphins breathe air.',
  'Dolphins swim in groups called pods.',
] as const;

export const ZHORAI_SCREEN = {
  animal: 'dolphins',
  prompt: "Tell Zhorai three things about dolphins. Then take a look at Zhorai's brain!",
  learnedTitle: 'What Zhorai learned from you about dolphins:',
  sentences: ZHORAI_SENTENCES,
  speakButton: 'Press and speak to add',
  showBrain: "Show Zhorai's brain",
  hideBrain: "Hide Zhorai's brain",
  brainIntro: "Here's a visualization of my brain about dolphins! Hover over the circles to see what sentences I learned.",
  mindmap: {
    nodes: [
      { id: 'center-dolphins', label: 'dolphins', type: 'concept', color: 'purple', size: 120, sourceSentences: [...ZHORAI_SENTENCES], connections: [] },
      { id: 'node-ocean', label: 'ocean', type: 'concept', color: 'blue', size: 100, sourceSentences: [ZHORAI_SENTENCES[0]], connections: ['center-dolphins'] },
      { id: 'node-fish', label: 'fish', type: 'concept', color: 'blue', size: 100, sourceSentences: [ZHORAI_SENTENCES[1]], connections: ['center-dolphins'] },
      { id: 'node-air', label: 'air', type: 'concept', color: 'blue', size: 100, sourceSentences: [ZHORAI_SENTENCES[2]], connections: ['center-dolphins'] },
      { id: 'node-pods', label: 'pods', type: 'concept', color: 'blue', size: 100, sourceSentences: [ZHORAI_SENTENCES[3]], connections: ['center-dolphins'] },
    ],
    edges: ['ocean', 'fish', 'air', 'pods'].map((w) => ({ id: `edge-${w}`, source: 'center-dolphins', target: `node-${w}` })),
  } satisfies MindmapData,
};

export type RecipientId = 'grandma' | 'friend' | 'class';
export const SHARE_PEOPLE: { id: RecipientId; label: string; phone: string; reply: string }[] = [
  { id: 'grandma', label: 'Grandma', phone: "Grandma's phone", reply: 'I love it! How did the AI know which word comes next?' },
  { id: 'friend', label: 'Best friend', phone: "Maya's tablet", reply: 'So cool. Can we make one about my cat?' },
  { id: 'class', label: 'Class', phone: 'Class page', reply: 'Ms. Lee: Wonderful! Can you show the class how it was made?' },
];
export const SHARE_COPY = {
  sendTo: 'Send it to',
  send: (label: string) => `Send to ${label}`,
  sent: 'Sent!',
  waiting: 'waiting for something lovely…',
  message: 'Loretta sent you a song',
  openIt: 'Open it up to see how it was made',
  replyMs: 1400,
};

// ---------------------------------------------------------------------------
// Why it matters + closing CTA
// ---------------------------------------------------------------------------

export const WHY_COPY = {
  eyebrow: 'why it matters',
  title: "To a kid, AI is magic. Magic doesn't build a mind.",
  stats: [
    {
      value: '30%',
      text: 'of K-12 kids already use AI. Most have no idea how it works.',
      source: 'PACE',
      href: 'https://edpolicyinca.org/newsroom/urgent-need-update-district-policies-student-use-artificial-intelligence-education',
    },
    {
      value: '88%',
      text: "of parents say AI will be necessary for their child's future.",
      source: 'ZDNet',
      href: 'https://www.zdnet.com/article/88-of-us-parents-see-ai-as-essential-to-their-childrens-education-survey/',
    },
  ],
};

export const VALUE_PROPS = [
  { title: 'Kids make real things', body: "Songs, stories and films they're proud to share. Not worksheets." },
  { title: 'Every creation opens up', body: 'They see how the AI made it, one guess at a time, and learn to ask “is that right?”' },
  { title: 'You do it together', body: 'Prompts on your screen help you ask the right question at the right moment.' },
];

export const CTA_COPY = {
  title: 'Make your first thing together.',
  monsters: [
    { src: '/images/pippy.png', width: 58 },
    { src: '/images/zhorai.png', width: 66 },
    { src: '/images/coda.png', width: 72 },
    { src: '/images/mori-course.png', width: 80 },
  ],
};
