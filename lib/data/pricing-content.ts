/**
 * Pricing page (/pricing) copy. DRAFT: `FREE_TOKENS` is a placeholder until the
 * free allowance is decided, and which features sit in which plan is a first
 * pass. Nothing is for sale yet, so every family button leads to the waitlist.
 */

/** TODO: replace "X" with the real allowance before launch. */
const FREE_TOKENS = 'X';
const PLUS_PRICE = '$5.99';

/** TODO: confirm this inbox exists before launch. */
export const SCHOOLS_CONTACT_EMAIL = 'hello@ailearningforkids.com';

export const PRICING_HEADER = {
  title: 'Pricing',
  lead: 'Start free. Add more when you want it.',
  body: 'Make songs, stories and films together, and learn how the AI behind them works.',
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
    highlight: `${FREE_TOKENS} tokens`,
    highlightNote: 'to make things with AI',
    features: ['1 AI lesson', 'Make songs, stories and films', 'See how the AI made it'],
  },
  {
    id: 'plus',
    name: 'Plus',
    price: PLUS_PRICE,
    per: '/child per month',
    builds: 'Everything in Free, and:',
    highlight: 'More tokens',
    highlightNote: 'for each child to keep making',
    features: ['All AI lessons', 'More songs, stories and films'],
    featured: true,
  },
];

export const FAMILY_COMPARE = {
  title: 'Compare plans',
  featureLabel: 'Features',
  /** `true` renders as a check mark. */
  rows: [
    { label: 'Tokens', free: FREE_TOKENS, plus: 'More' },
    { label: 'AI lessons', free: '1', plus: 'All' },
    { label: 'Make songs, stories and films', free: true, plus: true },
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
      q: 'What is a token?',
      a: 'Tokens are the small pieces an AI works in, a bit like syllables. Every song, story or film your child makes uses some of them.',
    },
    {
      q: 'How does pricing work with more than one child?',
      a: `Plus is ${PLUS_PRICE} a month for each child, so each one gets their own tokens and lessons.`,
    },
    {
      q: 'Can I sign up now?',
      a: "Not yet. Join the waitlist and we'll email you when we launch.",
    },
  ],
};
