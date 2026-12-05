import { barkAudio, cleaningSequence, compressedCopy, degreeFrequency, exampleSongAudio, rawGridAudio, renderSong, roundAudio, roundMix, SAMPLE_RATE, SONG_SECONDS } from '../synth';
import { guessSpec, writeCodes } from '../planner';
import { EXAMPLE_SONGS, ROUNDS } from '@/lib/data/song-lab-data';

const peak = (x: Float32Array) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const intent = { topic: 'dog' as const };
const spec = guessSpec(intent, 1);
const codes = writeCodes(spec, 1, intent);

describe('synth', () => {
  it('maps scale degrees to frequencies', () => {
    expect(degreeFrequency(440, 0, false)).toBeCloseTo(440);
    expect(degreeFrequency(440, 7, false)).toBeCloseTo(880);
    expect(degreeFrequency(440, 2, true)).toBeLessThan(degreeFrequency(440, 2, false));
  });

  it('renders a song of the right length without clipping', () => {
    const s = renderSong(codes, spec, 3);
    expect(s.length).toBe(Math.floor((SONG_SECONDS + 0.5) * SAMPLE_RATE));
    expect(peak(s)).toBeLessThanOrEqual(0.95 + 1e-6);
    expect(peak(s)).toBeGreaterThan(0.1);
  });

  it('cleanup rounds go from noisy to clean', () => {
    expect(roundMix(0)).toMatchObject({ melody: 0, noise: 1 });
    expect(roundMix(ROUNDS)).toEqual({});
    expect((roundMix(4).blur ?? 0)).toBeGreaterThan(roundMix(6).blur ?? 0);
    expect(roundAudio(codes, spec, 3, 0)).not.toEqual(roundAudio(codes, spec, 3, ROUNDS));
    expect(cleaningSequence(codes, spec, 3).length).toBe(Math.floor(0.5 * SAMPLE_RATE) * (ROUNDS + 1));
  });

  it('plays every example song', () => {
    EXAMPLE_SONGS.forEach((s) => expect(peak(exampleSongAudio(s))).toBeGreaterThan(0.1));
  });

  it('makes a bark, a buzz, and a worse copy with less practice', () => {
    expect(barkAudio().length).toBe(Math.floor(1.2 * SAMPLE_RATE));
    expect(rawGridAudio([0.5, -0.5], 1).length).toBe(2 * Math.floor(SAMPLE_RATE / 2));
    const orig = renderSong(codes, spec, 3);
    const err = (c: Float32Array) => c.reduce((a, v, i) => a + Math.abs(v - orig[i]), 0);
    expect(err(compressedCopy(orig, 0.95))).toBeLessThan(err(compressedCopy(orig, 0)));
  });
});
