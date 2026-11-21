/**
 * First-line blocklist for song inputs/outputs (PRD 0005 §5.2 Safety).
 * Matched on whole words, case-insensitive, after simple leetspeak folding.
 * This is a cheap backstop — the OpenAI moderation call is the main check.
 * Keep it short and obvious; over-blocking frustrates kids writing normal songs.
 */
export const BLOCKED_TERMS: string[] = [
  // profanity
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cunt', 'piss', 'slut', 'whore',
  // sexual
  'sex', 'sexy', 'porn', 'nude', 'naked', 'boobs', 'penis', 'vagina',
  // violence / self-harm
  'kill yourself', 'kys', 'suicide', 'murder', 'rape', 'shoot up', 'behead',
  // drugs
  'cocaine', 'heroin', 'meth', 'weed', 'vape',
  // slurs (abbreviated list — the moderation API covers the long tail)
  'nigger', 'nigga', 'faggot', 'retard',
];

/** Patterns for personal info a child might accidentally put in a song. */
export const PERSONAL_INFO_PATTERNS: RegExp[] = [
  /\b[\w.+-]+@[\w-]+\.[\w.]+\b/, // email
  /\b(?:\+?\d[\s.-]?){9,14}\d\b/, // phone-ish number
  /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd|lane|ln|drive|dr)\b/i, // street address
];
