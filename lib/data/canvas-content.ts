/**
 * Copy and content for the Canvas (PRD 0005). Kept out of components so it can be
 * edited (and later localized) in one place.
 *
 * Side-panel lines are addressed to the CHILD by default. Lines with
 * audience 'parent' render with a "For grown-ups" label. v1 copy is placeholder.
 */

import type { MenuChoice, SongStage, ZhoraiEvent, ZhoraiLine } from '@/types/canvas';

export const ZHORAI_IMAGE = '/images/zhorai-character.png';

export const GREETING = {
  hello: 'Hi!',
  question: 'What would you like to do today?',
  /** ms each phase lasts on a first visit */
  helloMs: 1200,
  typeCharMs: 45,
} as const;

/** The text box next to Zhorai, and what Zhorai says back. */
export const ASK_ZHORAI_COPY = {
  label: 'Tell Zhorai what you want to do',
  placeholder: 'Type here…',
  send: 'Send',
  replies: {
    'create-song': 'Let’s make a song! I put a song card on your canvas.',
    'teach-zhorai': 'Yay, you’re going to teach me! I put the lesson on your canvas.',
    'create-story': 'Let’s write a story! I put a story card on your canvas.',
    'create-animation': 'Animations are coming soon! For now, we can make a song or you can teach me.',
    options: 'Here’s what we can do with AI together. Pick one!',
    unknown: 'Hmm, I can’t help with that one. But here’s what we can do together!',
  },
} as const;

export const MENU_MODES = [
  { value: 'create', label: 'Create' },
  { value: 'teach', label: 'Teach' },
] as const;

export const MENU_CHOICES: MenuChoice[] = [
  {
    id: 'create-song',
    mode: 'create',
    title: 'Create a song',
    description: 'Make a real song with AI',
  },
  {
    id: 'create-story',
    mode: 'create',
    title: 'Create a story',
    description: 'Write a picture book together, one page at a time',
  },
  {
    id: 'create-animation',
    mode: 'create',
    title: 'Create an animation',
    description: 'Bring a drawing to life',
    isComingSoon: true,
  },
  {
    id: 'teach-zhorai',
    mode: 'teach',
    title: 'Teach Zhorai',
    description: 'Help Zhorai learn about animals',
  },
];

export const SONG_INPUT_COPY = {
  modePrompt: 'Describe it',
  modeLyrics: 'Write my own lyrics',
  promptLabel: 'What should your song be about?',
  promptPlaceholder: 'A pop song about trees that dance in the wind',
  lyricsLabel: 'Your lyrics',
  lyricsPlaceholder: '[verse]\nThe trees are swaying side to side\n\n[chorus]\nDance, dance, little leaves',
  styleLabel: 'What should it sound like?',
  stylePlaceholder: 'Happy pop with guitar',
  cta: 'Create',
  retry: 'Try again',
  maxPromptChars: 200,
  maxLyricsChars: 1200,
  maxStyleChars: 120,
} as const;

/** Friendly copy Zhorai cycles through while a stage runs. */
export const SONG_PROGRESS: Record<SongStage, { title: string; lines: string[] }> = {
  lyrics: {
    title: 'Writing the words',
    lines: [
      'I’m thinking of words that rhyme…',
      'Picking a chorus you can sing along to…',
      'Counting the beats in each line…',
    ],
  },
  music: {
    title: 'Making the music',
    lines: [
      'Choosing the instruments…',
      'Finding a melody for your words…',
      'Mixing it all together. Songs take a little while!',
      'Almost there… adding the finishing touches.',
    ],
  },
};

export const SONG_CARD_COPY = {
  remix: 'Remix',
  remixSoon: 'Remix is coming soon! You’ll be able to change your song and compare.',
  openUp: 'Open it up',
  openUpSoon: 'Coming soon: open up your song to see how the AI made it, layer by layer.',
  skippedLyrics: 'Your own words',
} as const;

export const STORY_COPY = {
  promptLabel: 'What should your story be about?',
  promptPlaceholder: 'A shy dragon who wants to make a friend',
  cta: 'Start my story',
  retry: 'Try again',
  writingFirst: 'Writing the first page…',
  writingNext: 'Writing the next page…',
  next: 'Next page',
  prev: 'Previous page',
  edit: 'Edit this page',
  save: 'Save',
  cancel: 'Cancel',
  editLabel: 'Change the words on this page',
  editedBadge: 'Your words',
  editNote: 'The next page the AI writes will follow your new words.',
  pageLabel: (n: number) => `Page ${n}`,
  theEnd: 'The End',
  maxPromptChars: 200,
  /** Matches STORY_LIMITS.pageMax on the server. The server also decides the last page. */
  maxPageChars: 600,
} as const;

export const STORY_ERRORS = {
  generic: 'Oops, I couldn’t write that page. Let’s try again!',
  moderation: 'Let’s try different words. Stories here need to be kind and friendly for everyone.',
  interrupted: 'The story stopped while I was writing. Press Try again to keep going.',
} as const;

export const FRIENDLY_ERRORS = {
  generic: 'Oops, something went wrong making your song. Let’s try again!',
  moderation: 'Let’s try different words. Songs here need to be kind and friendly for everyone.',
  rateLimited: 'We’ve made a lot of songs! Let’s take a short break and try again in a few minutes.',
  interrupted: 'Your song stopped before it finished. Press Create to try again.',
  network: 'I couldn’t reach the music studio. Check your internet and try again.',
} as const;

/** Event-driven side-panel lines. Each event can post several lines in order. */
export const ZHORAI_LINES: Record<ZhoraiEvent, ZhoraiLine[]> = {
  welcome: [
    { audience: 'child', text: 'Hi, I’m Zhorai! We can make songs together, or you can teach me new things.' },
    {
      audience: 'parent',
      text: 'This is a building space, not a course. Let your child choose, then explore together. Nothing here is a black box: later you’ll be able to open each creation to see how the AI made it.',
    },
  ],
  'song-started': [
    { audience: 'child', text: 'Ooh, I can’t wait to hear it! First I write the words, then I make the music.' },
    {
      audience: 'parent',
      text: 'While you wait, ask: what do you think the AI needs to know to make a song?',
    },
  ],
  'song-ready': [
    { audience: 'child', text: 'Your song is ready! Want to hear it?' },
    { audience: 'parent', text: 'Ask: what do you think the AI heard in your words?' },
  ],
  'song-error': [
    { audience: 'child', text: 'Hmm, that one didn’t work. Let’s try again together!' },
  ],
  'story-started': [
    { audience: 'child', text: 'Once upon a time… I’ll write one page, then you decide what happens next!' },
    {
      audience: 'parent',
      text: 'The AI writes only one page at a time and can’t see the future. Try changing a page, then ask: how did the next page change because of what you wrote?',
    },
  ],
  'story-error': [
    { audience: 'child', text: 'Oops, I lost my place in the story. Let’s try that page again!' },
  ],
  'lesson-opened': [
    { audience: 'child', text: 'Thanks for teaching me! I learn from the sentences you give me.' },
    {
      audience: 'parent',
      text: 'In this lesson your child is the teacher. Notice how Zhorai only knows what it was told — ask what would happen if it were told something wrong.',
    },
  ],
  'lesson-completed': [
    { audience: 'child', text: 'You did it! I learned so much from you.' },
    { audience: 'parent', text: 'Ask: how is the way Zhorai learned different from how you learn?' },
  ],
};

export const SIDE_PANEL_COPY = {
  title: 'Zhorai',
  parentLabel: 'For grown-ups',
  open: 'Talk to Zhorai',
  close: 'Close',
  empty: 'Zhorai will chat here as you make things.',
} as const;
