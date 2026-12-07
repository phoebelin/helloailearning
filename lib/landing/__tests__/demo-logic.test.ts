import { END, NEW_LINE } from '@/lib/data/song-lab-data';
import { PARENT_PROMPTS, ZHORAI_ANSWERS } from '@/lib/data/landing-content';
import {
  guessLabel,
  isSpecialToken,
  parentPhase,
  parentPrompt,
  zhoraiAnswer,
  zhoraiOutcome,
} from '../demo-logic';

describe('Zhorai answer logic', () => {
  it("doesn't know anything when nothing was taught", () => {
    expect(zhoraiOutcome([])).toBe('empty');
    expect(zhoraiAnswer([])).toEqual(ZHORAI_ANSWERS.empty);
  });

  it('answers correctly once the dolphin fact was taught', () => {
    expect(zhoraiOutcome(['dolphin'])).toBe('taught');
    expect(zhoraiOutcome(['shark', 'dolphin', 'octo'])).toBe('taught');
    expect(zhoraiAnswer(['dolphin']).note).toBe('It answered from what you taught it.');
  });

  it('guesses wrong from other facts when dolphins were never taught', () => {
    for (const f of ['whale', 'shark', 'octo'] as const) {
      expect(zhoraiOutcome([f])).toBe('guessed');
    }
    expect(zhoraiOutcome(['whale', 'shark', 'octo'])).toBe('guessed');
    expect(zhoraiAnswer(['shark']).note).toMatch(/^Wrong!/);
  });

  it('accepts any iterable, including a Set', () => {
    expect(zhoraiOutcome(new Set(['dolphin'] as const))).toBe('taught');
  });
});

describe('parent prompt phase logic', () => {
  it('starts before the first word', () => {
    expect(parentPhase(0, false)).toBe('start');
  });

  it('is writing once a word has been picked', () => {
    expect(parentPhase(1, false)).toBe('writing');
    expect(parentPhase(9, false)).toBe('writing');
  });

  it('ends when the model has guessed the end, whatever the length', () => {
    expect(parentPhase(12, true)).toBe('ended');
  });

  it('asks about the current top guess while writing', () => {
    expect(parentPrompt('writing', 'dog').question).toBe('“Why do you think “dog” is its top guess?”');
    expect(parentPrompt('writing', NEW_LINE).question).toContain('“new line”');
    expect(parentPrompt('writing', END).question).toContain('“the end”');
  });

  it('uses the fixed questions for start and end', () => {
    expect(parentPrompt('start', 'my')).toEqual(PARENT_PROMPTS.start);
    expect(parentPrompt('ended', null)).toEqual(PARENT_PROMPTS.ended);
  });
});

describe('guess labels', () => {
  it('names the special tokens and marks them', () => {
    expect(guessLabel(NEW_LINE)).toBe('new line');
    expect(guessLabel(END)).toBe('the end');
    expect(guessLabel('park')).toBe('park');
    expect(isSpecialToken(NEW_LINE)).toBe(true);
    expect(isSpecialToken(END)).toBe(true);
    expect(isSpecialToken('park')).toBe(false);
  });
});
