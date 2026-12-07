import { Caveat, Figtree, Young_Serif } from 'next/font/google';

/**
 * Landing page type (PRD 0007 §6): Young Serif for headings, the lyric line and
 * big numbers; Figtree for body and UI; Caveat for handwritten eyebrows only.
 * Exposed as CSS variables and applied on the `.landing` root.
 */
export const youngSerif = Young_Serif({ subsets: ['latin'], weight: '400', variable: '--font-lp-serif' });
export const figtree = Figtree({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-lp-sans' });
// Caveat loads as a variable font (no `weight`): asking Google Fonts for discrete
// Caveat weights returns extensionless `/l/font?kit=` URLs, which crash next/font
// at build time ("Cannot read properties of null (reading '1')"). The variable
// axis (400–700) still covers the 500/600/700 the page uses.
export const caveat = Caveat({ subsets: ['latin'], variable: '--font-lp-hand' });

export const landingFontVars = `${youngSerif.variable} ${figtree.variable} ${caveat.variable}`;
