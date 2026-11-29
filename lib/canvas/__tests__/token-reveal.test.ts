import { splitIntoTokens, splitIntoWords } from '../token-reveal';
import type { TokenLogprob } from '@/types/canvas';

const toks = (...tokens: string[]): TokenLogprob[] => tokens.map((token) => ({ token, logprob: 0, top: [] }));

describe('splitIntoTokens', () => {
  it('keeps only the tokens that make up the page, dropping format labels', () => {
    const lp = toks('TITLE', ':', ' Terry', '\n', 'PAGE', ':\n', 'Once', ' upon', ' a', ' time', '.');
    expect(splitIntoTokens('Once upon a time.', lp)).toEqual(['Once', ' upon', ' a', ' time', '.']);
  });

  it('trims tokens that straddle the start of the page', () => {
    const lp = toks('PAGE', ':\nOnce', ' upon', ' a', ' time', '.');
    expect(splitIntoTokens('Once upon a time.', lp)).toEqual(['Once', ' upon', ' a', ' time', '.']);
  });

  it('falls back to words when there are no tokens or they do not match', () => {
    expect(splitIntoTokens('Once upon a time.', null)).toEqual(['Once ', 'upon ', 'a ', 'time.']);
    expect(splitIntoTokens('Edited words here', toks('Totally', ' different'))).toEqual(['Edited ', 'words ', 'here']);
  });

  it('always joins back to the exact text', () => {
    const text = 'He paused. "I need a pilot!"\nThe end.';
    const lp = toks('PAGE', ':\n', 'He', ' paused', '.', ' "', 'I', ' need', ' a', ' pilot', '!"\n', 'The', ' end', '.');
    expect(splitIntoTokens(text, lp).join('')).toBe(text);
    expect(splitIntoWords(text).join('')).toBe(text);
  });
});
