import { codeId, guessSpec, nextCodeOptions, notesOf, soundingDegree, writeCodes } from '../planner';
import { CODE_COUNT } from '@/lib/data/song-lab-data';
import type { AudioCode } from '@/types/song-lab';

describe('planner', () => {
  it('keeps what the prompt asked for and tags guesses', () => {
    const s = guessSpec({ topic: 'party', speed: 'fast', instrument: 'synth' }, 1);
    expect(s.tempo).toEqual({ value: 140, fromPrompt: true });
    expect(s.instrument).toEqual({ value: 'synth', fromPrompt: true });
    expect(s.mood.fromPrompt).toBe(false);
    expect(s.key.fromPrompt).toBe(false);
  });

  it('guesses a tempo near the topic tempo, and re-guesses with a new seed', () => {
    const tempos = [1, 2, 3, 4, 5].map((seed) => guessSpec({ topic: 'dog' }, seed).tempo.value);
    tempos.forEach((t) => expect(Math.abs(t - 112)).toBeLessThanOrEqual(10));
    expect(new Set(tempos).size).toBeGreaterThan(1);
  });

  it('sad and dreamy moods go minor', () => {
    expect(guessSpec({ topic: 'any', mood: 'sad' }, 1).key.value).toBe('minor');
    expect(guessSpec({ topic: 'any', mood: 'happy' }, 1).key.value).toBe('major');
  });

  it('writes exactly 20 codes, starting with a note, deterministic per seed', () => {
    const intent = { topic: 'dog' as const };
    const spec = guessSpec(intent, 1);
    const a = writeCodes(spec, 1, intent);
    expect(a).toHaveLength(CODE_COUNT);
    expect(a[0].kind).toBe('hit');
    expect(writeCodes(spec, 1, intent)).toEqual(a);
    expect(nextCodeOptions(a, spec.tempo.value)).toEqual([]);
  });

  it('turns codes into notes: holds lengthen, rests break', () => {
    const codes: AudioCode[] = [
      { kind: 'hit', degree: 2 },
      { kind: 'hold', degree: 2 },
      { kind: 'rest', degree: -1 },
      { kind: 'hit', degree: 4 },
    ];
    const notes = notesOf(codes);
    expect(notes).toHaveLength(2);
    expect(notes[0].dur).toBeCloseTo(0.4);
    expect(notes[1].start).toBeCloseTo(0.6);
    expect(soundingDegree(codes, 1)).toBe(2);
    expect(soundingDegree(codes, 2)).toBeNull();
  });

  it('gives the same code number to the same kind of slice', () => {
    expect(codeId({ kind: 'hit', degree: 3 })).toBe(codeId({ kind: 'hit', degree: 3 }));
    expect(codeId({ kind: 'hit', degree: 3 })).not.toBe(codeId({ kind: 'hold', degree: 3 }));
    expect(codeId({ kind: 'hit', degree: 11 })).toBeLessThan(64000);
  });
});
