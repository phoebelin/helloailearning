import {
  buildStylePrompt,
  cleanText,
  DEFAULT_STYLE,
  SONG_LIMITS,
  validateGenerateRequest,
  validateLyricsRequest,
} from '../validation';
import { checkBlocklist, moderate } from '../moderation';
import { parseLyricSections } from '../sections';
import { parseLyricsOutput } from '@/lib/services/lyrics';
import { buildElevenLabsPlan } from '@/lib/services/music/elevenlabs';
import { synthMelodyWav } from '@/lib/services/music/mock';
import { getMusicProvider, MusicConfigError } from '@/lib/services/music';

describe('song request validation', () => {
  it('accepts and cleans a valid prompt', () => {
    expect(validateLyricsRequest({ prompt: '  a  song\u0000 about trees  ' })).toEqual({
      ok: true,
      value: { prompt: 'a song about trees' },
    });
  });

  it.each([
    [null, 'Body must be a JSON object'],
    [[], 'Body must be a JSON object'],
    [{}, 'prompt must be a string'],
    [{ prompt: 42 }, 'prompt must be a string'],
    [{ prompt: '   ' }, 'prompt is required'],
    [{ prompt: 'a'.repeat(SONG_LIMITS.promptMax + 1) }, `prompt must be at most ${SONG_LIMITS.promptMax} characters`],
  ])('rejects lyrics request %p', (body, error) => {
    expect(validateLyricsRequest(body)).toEqual({ ok: false, error });
  });

  it('accepts generate requests with optional style', () => {
    expect(validateGenerateRequest({ lyrics: '[verse]\nhi' })).toEqual({
      ok: true,
      value: { lyrics: '[verse]\nhi', style: '' },
    });
  });

  it.each([
    [{ lyrics: 1 }, 'lyrics must be a string'],
    [{ lyrics: 'x', style: 3 }, 'style must be a string'],
    [{ lyrics: '' }, 'lyrics are required'],
    [{ lyrics: 'a'.repeat(SONG_LIMITS.lyricsMax + 1) }, `lyrics must be at most ${SONG_LIMITS.lyricsMax} characters`],
    [{ lyrics: 'ok', style: 'b'.repeat(SONG_LIMITS.styleMax + 1) }, `style must be at most ${SONG_LIMITS.styleMax} characters`],
  ])('rejects generate request %p', (body, error) => {
    expect(validateGenerateRequest(body)).toEqual({ ok: false, error });
  });

  it('cleanText keeps line breaks but collapses blank runs', () => {
    expect(cleanText('a\r\n\n\n\nb\t\tc')).toBe('a\n\nb c');
  });

  it('always appends the kid-safe style suffix', () => {
    expect(buildStylePrompt('jazz')).toMatch(/^jazz, family-friendly/);
    expect(buildStylePrompt('')).toMatch(new RegExp(`^${DEFAULT_STYLE}, family-friendly`));
  });
});

describe('moderation blocklist', () => {
  it('allows ordinary kids songs', () => {
    expect(checkBlocklist('A pop song about trees and my dog Max').allowed).toBe(true);
    expect(checkBlocklist('Sussex is sunny, class assembly is fun').allowed).toBe(true);
  });

  it('blocks profanity, including simple leetspeak', () => {
    expect(checkBlocklist('this is sh1t').reason).toBe('blocklist');
    expect(checkBlocklist('F U C K').allowed).toBe(true); // spaced letters are left to the API check
    expect(checkBlocklist('fuck').reason).toBe('blocklist');
  });

  it('blocks personal info', () => {
    expect(checkBlocklist('email me at kid@example.com').reason).toBe('personal-info');
    expect(checkBlocklist('call 555 123 4567').reason).toBe('personal-info');
    expect(checkBlocklist('I live at 12 Maple Street').reason).toBe('personal-info');
  });

  it('moderate() fails if any text is blocked (dev, no API key)', async () => {
    const env = { ...process.env };
    delete process.env.LYRICS_LLM_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      expect((await moderate('happy song', 'about sh1t')).allowed).toBe(false);
      expect((await moderate('happy song', '')).allowed).toBe(true);
    } finally {
      process.env = env;
    }
  });
});

describe('lyrics parsing', () => {
  it('parses the TITLE/STYLE/LYRICS format', () => {
    const out = parseLyricsOutput('TITLE: "Dancing Trees"\nSTYLE: bouncy pop, ukulele\nLYRICS:\n[verse]\nLeaves go round\n[chorus]\nDance dance');
    expect(out).toEqual({
      title: 'Dancing Trees',
      style: 'bouncy pop, ukulele',
      lyrics: '[verse]\nLeaves go round\n[chorus]\nDance dance',
    });
  });

  it('returns null when required parts are missing', () => {
    expect(parseLyricsOutput('just some words')).toBeNull();
    expect(parseLyricsOutput('TITLE: x\nLYRICS:')).toBeNull();
  });

  it('splits tagged lyrics into sections; untagged text becomes a verse', () => {
    expect(parseLyricSections('[verse]\na\nb\n\n[chorus]\nc')).toEqual([
      { name: 'verse', lines: ['a', 'b'] },
      { name: 'chorus', lines: ['c'] },
    ]);
    expect(parseLyricSections('hello\nworld')).toEqual([{ name: 'verse', lines: ['hello', 'world'] }]);
  });
});

describe('music providers', () => {
  it('builds an ElevenLabs composition plan within API limits', () => {
    const plan = buildElevenLabsPlan('[verse]\na\n[chorus]\nb\n[verse]\nc\n[chorus]\nd', 'pop, ukulele, happy', 60);
    expect(plan.positive_global_styles).toEqual(['pop', 'ukulele', 'happy']);
    expect(plan.sections).toHaveLength(4);
    for (const s of plan.sections) {
      expect(s.duration_ms).toBeGreaterThanOrEqual(3000);
      expect(s.duration_ms).toBeLessThanOrEqual(120000);
    }
    expect(plan.sections.reduce((t, s) => t + s.duration_ms, 0)).toBe(60000);
  });

  it('mock provider produces a valid WAV header', () => {
    const wav = synthMelodyWav('test', 1);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe('WAVE');
  });

  it('refuses the mock provider in production', () => {
    const env = { ...process.env };
    try {
      Object.assign(process.env, { NODE_ENV: 'production', MUSIC_PROVIDER: 'mock' });
      expect(() => getMusicProvider()).toThrow(MusicConfigError);
    } finally {
      process.env = env;
    }
  });

  it('requires a key for the selected real provider', () => {
    const env = { ...process.env };
    try {
      process.env.MUSIC_PROVIDER = 'ace-step';
      delete process.env.FAL_KEY;
      expect(() => getMusicProvider()).toThrow('FAL_KEY is not configured');
    } finally {
      process.env = env;
    }
  });
});
