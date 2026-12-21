/**
 * Privacy policy copy for /privacy. Plain language, written for parents.
 * Covers the public, pre-launch site only (landing page, waitlist, /login form).
 * Publish an updated policy before kids can use the product itself.
 */

export const PRIVACY_CONTACT_EMAIL = 'privacy@ailearningforkids.com';
export const PRIVACY_LAST_UPDATED = 'December 20, 2026';

export const PRIVACY_INTRO =
  "AI Learning for Kids makes hands-on activities that help parents and kids learn how AI works, together. " +
  "We're getting ready to launch, and right now this website is mostly a way to join our waitlist. " +
  'This policy explains what we collect on ailearningforkids.com, why, and the choices you have.';

export const PRIVACY_SHORT_VERSION = [
  "We only collect a parent's or guardian's email address (and name, if you give it to us) when you join the waitlist.",
  "We use it to tell you about our launch and to invite you into our community: we may reach out about user research (like trying new activities and telling us what you think) and send you updates.",
  "We don't sell it, rent it, or use it for advertising.",
  'There are no ads, no tracking cookies and no analytics on this site.',
  'The demos on our home page run entirely in your browser. Nothing typed into them is sent to us.',
  "Ask us any time and we'll delete your information.",
];

export interface PrivacySection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  /** Paragraphs shown after the bullets. */
  after?: string[];
}

export const PRIVACY_CONTACT_HEADING = 'How can you contact us?';

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    id: 'what-we-collect',
    heading: 'What information do we collect?',
    paragraphs: ['When you join the waitlist, we collect:'],
    bullets: [
      'Your email address.',
      'Your name, if you sign up from our login page (the home page only asks for an email).',
      'The date you signed up.',
      "Like every website, our servers see your IP address and basic browser information when you visit. We use your IP address briefly to stop spam and abuse, such as limiting repeated sign-up attempts. We don't use it to identify you or build a profile of you.",
    ],
  },
  {
    id: 'how-we-use-it',
    heading: 'How do we use your information?',
    paragraphs: [
      'We use your email to:',
    ],
    bullets: [
      'Send you news about our launch and early access.',
      'Invite you to join our community of families, including reaching out about user research, like trying new activities and telling us what you think. Taking part is always your choice.',
      'Send you occasional updates about what we are building.',
    ],
    after: [
      "If you sign up twice, we keep one entry. We don't use your information for advertising, and we don't combine it with information from other sources.",
    ],
  },
  {
    id: 'children',
    heading: "How do we protect children's privacy?",
    paragraphs: [
      'This website is for parents and guardians. The waitlist is for adults, and we do not knowingly collect personal information from children under 13.',
      "The demos on our home page are built so a child can try them without sharing anything: they run in the browser, and nothing typed or chosen in them leaves the device or is saved by us.",
      "If you believe a child has given us their information, contact us and we'll delete it.",
    ],
  },
  {
    id: 'cookies',
    heading: 'Do we use cookies or tracking?',
    paragraphs: [
      "We don't use advertising or analytics cookies, and we don't track you across other websites.",
      'If we invite you to preview our unreleased product, we set a single cookie that only remembers that you have preview access.',
    ],
  },
  {
    id: 'sharing',
    heading: 'Do we share your information?',
    paragraphs: [
      "We don't sell, rent or trade your information. We use a small number of trusted service providers to run this website and store the waitlist. They may only use your information to provide those services to us.",
      'We may disclose information if the law requires it, or to protect the safety of our users or others.',
    ],
  },
  {
    id: 'how-long',
    heading: 'How long do we keep it?',
    paragraphs: [
      'We keep your email until you unsubscribe or ask us to delete it, or until we no longer need it for the purposes above, whichever comes first.',
    ],
  },
  {
    id: 'your-choices',
    heading: 'How can you see, change or delete your information?',
    paragraphs: [
      'Every email we send will include a way to unsubscribe. You can also email us at any time to see the information we have about you, correct it, or have it deleted.',
    ],
  },
  {
    id: 'security',
    heading: 'How do we keep it safe?',
    paragraphs: [
      'We take reasonable steps to protect your information, including limiting who can access it. No system is perfectly secure, but we work to keep what you share with us safe.',
    ],
  },
  {
    id: 'launch',
    heading: 'What happens when we launch?',
    paragraphs: [
      'Before kids can use our activities and create projects, we will publish an updated privacy policy that explains what that experience collects and how parents stay in control, including asking for a parent\'s consent where the law requires it.',
    ],
  },
  {
    id: 'changes',
    heading: 'Will this policy change?',
    paragraphs: [
      "If we change this policy, we'll update the date at the top of this page. If a change is significant, we'll also email the people on our waitlist.",
    ],
  },
];
