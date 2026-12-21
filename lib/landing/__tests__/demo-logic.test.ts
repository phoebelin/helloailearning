import { END, NEW_LINE } from '@/lib/data/song-lab-data';
import { PARENT_PROMPTS } from '@/lib/data/landing-content';
import {
  guessLabel,
  isSpecialToken,
  parentPhase,
  parentPrompt,
} from '../demo-logic';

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
