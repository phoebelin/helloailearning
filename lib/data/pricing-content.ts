/**
 * Pricing page (/pricing) copy. DRAFT: plans, prices and credit amounts are a
 * first pass. Nothing is for sale yet, so every family button leads to the
 * waitlist. Creations are counted in credits (story 1, song 2, short film 5);
 * short films aren't live, so only ever mention them as coming soon.
 */

const PLUS_PRICE = '$9.99';
const PLUS_YEARLY = '$79';
const PLUS_CREDITS = 40;

/** TODO: confirm this inbox exists before launch. */
export const SCHOOLS_CONTACT_EMAIL = 'hello@ailearningforkids.com';

export const PRICING_HEADER = {
  title: 'Pricing',
  lead: 'Start free. Upgrade when your family wants to make more.',
  body: 'Make songs and stories together, and learn how the AI behind them works.',
} as const;

export type AudienceId = 'families' | 'schools';
export const AUDIENCES: { id: AudienceId; label: string }[] = [
  { id: 'families', label: 'For families' },
  { id: 'schools', label: 'For schools' },
];

export interface FamilyPlan {
  id: 'free' | 'plus';
  name: string;
  price: string;
  per: string;
  /** Leads into the list on plans that build on the one before. */
  builds?: string;
  highlight: string;
  highlightNote: string;
  features: string[];
  featured?: boolean;
}

export const FAMILY_PLANS: FamilyPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    per: '/month',
    highlight: '2 starter creations',
    highlightNote: 'one-time, songs or stories',
    features: ['2 AI lessons (Teach Zhorai and Find the Secret Rule)', 'Make songs and stories', 'See how the AI made it'],
  },
  {
    id: 'plus',
    name: 'Family Plus',
    price: PLUS_PRICE,
    per: `/month for up to 3 kids (or ${PLUS_YEARLY}/year)`,
    builds: 'Everything in Free, and:',
    highlight: `${PLUS_CREDITS} creation credits/month`,
    highlightNote: 'shared across the family (1 credit = a story, 2 credits = a song)',
    features: [
      'Up to 3 kids on one family plan',
      'All AI lessons, plus new ones as they launch',
      'More songs and stories (short films coming soon)',
    ],
    featured: true,
  },
];

export const FAMILY_COMPARE = {
  title: 'Compare plans',
  featureLabel: 'Features',
  /** `true` renders as a check mark. */
  rows: [
    { label: 'Creation allowance', free: '2 starter creations (one-time)', plus: `${PLUS_CREDITS} credits/month` },
    { label: 'Kids included', free: '1', plus: 'Up to 3' },
    { label: 'AI lessons', free: '2', plus: 'All' },
    { label: 'Make songs and stories', free: true, plus: true },
    { label: 'See how the AI made it', free: true, plus: true },
  ] as { label: string; free: string | true; plus: string | true }[],
};

export const SCHOOLS_COPY = {
  title: 'Bring it to your classroom.',
  body: "We're planning a version for schools and would love to shape it with teachers. Tell us about your class and we'll work out pricing together.",
  button: 'Contact us',
  plansTitle: "What we're planning",
  plans: [
    { title: 'Teacher dashboard', body: "See how each student's projects and lessons are going." },
    { title: 'Class codes', body: 'Students join with a code from their teacher.' },
    { title: 'Assignments', body: 'Set a lesson or a project for the whole class.' },
    { title: 'Volume pricing', body: 'One price for a class, a grade or a school.' },
  ],
};

export const PRICING_FAQ = {
  title: 'Questions',
  items: [
    {
      q: 'How do creation credits work?',
      a: `Different projects take different amounts of AI work, so we use simple credits instead of confusing technical limits: 1 credit makes a story, and 2 credits make a song. When short films launch, they'll use 5 credits. Your family's ${PLUS_CREDITS} credits refresh every month.`,
    },
    {
      q: 'How does pricing work with more than one child?',
      a: `Family Plus is ${PLUS_PRICE} a month (or ${PLUS_YEARLY} a year) for up to 3 kids. Everyone shares the monthly creation credits and gets access to all AI lessons.`,
    },
    {
      q: 'Can I sign up now?',
      a: "Not yet. Join the waitlist and we'll email you when we launch.",
    },
  ],
};
