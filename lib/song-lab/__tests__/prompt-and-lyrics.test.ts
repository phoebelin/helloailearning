import { readPrompt } from '../prompt-reader';
import { candidates, lyricLines, lyricWords, parseScores, sample, softmax, surpriseLevel, writeLyrics } from '../lyrics-model';
import { rngOf } from '../rng';
import { END, NEW_LINE } from '@/lib/data/song-lab-data';

describe('readPrompt', () => {
  it('spots topic, speed, mood and instrument', () => {
    expect(readPrompt('a fast birthday party song with synths')).toEqual({ topic: 'party', speed: 'fast', instrument: 'synth' });
    expect(readPrompt('A calm song about the OCEAN')).toEqual({ topic: 'ocean', mood: 'calm' });
    expect(readPrompt('a slow sad piano song')).toEqual({ topic: 'any', speed: 'slow', mood: 'sad', instrument: 'piano' });
  });
  it('falls back to "any" with nothing it knows', () => {
    expect(readPrompt('')).toEqual({ topic: 'any' });
  });
});

describe('lyrics model', () => {
  it('parses scores with NL as a line break', () => {
    expect(parseScores('my:3 NL:1.5')).toEqual([['my', 3], [NEW_LINE, 1.5]]);
  });

  it('softmax sums to 1, sorts high first, and flattens with more surprise', () => {
    const c = parseScores('a:3 b:1 c:0');
    const cool = softmax(c, 0.5);
    const hot = softmax(c, 2.5);
    expect(cool.reduce((s, [, p]) => s + p, 0)).toBeCloseTo(1);
    expect(cool[0][0]).toBe('a');
    expect(hot[0][1]).toBeLessThan(cool[0][1]);
  });

  it('samples by weight', () => {
    const c = parseScores('a:3 b:0');
    expect(sample(c, 1, () => 0)).toBe('a');
    expect(sample(c, 1, () => 0.999)).toBe('b');
  });

  it('starts lines from the topic start words and ends after the end token', () => {
    expect(candidates([], 'dog').map(([w]) => w)).toEqual(['my', 'little', 'oh']);
    expect(candidates(['my', 'dog', END], 'dog')).toEqual([]);
    const afterBreak = candidates(['my', 'dog', NEW_LINE], 'dog').map(([w]) => w);
    expect(afterBreak).toContain(END);
  });

  it('always finishes, deterministically for a seed', () => {
    const a = writeLyrics('dog', 1, rngOf(7));
    const b = writeLyrics('dog', 1, rngOf(7));
    expect(a).toEqual(b);
    expect(a[a.length - 1]).toBe(END);
    expect(a.length).toBeLessThanOrEqual(26);
    expect(lyricWords(a).every((w) => w !== NEW_LINE && w !== END)).toBe(true);
  });

  it('splits lines and capitalises the first word', () => {
    expect(lyricLines(['my', 'dog', NEW_LINE, 'the', 'park', END])).toEqual([['My', 'dog'], ['The', 'park']]);
  });

  it('labels surprise', () => {
    expect(surpriseLevel(0.4)).toBe('safe');
    expect(surpriseLevel(1)).toBe('normal');
    expect(surpriseLevel(2)).toBe('wild');
  });
});
