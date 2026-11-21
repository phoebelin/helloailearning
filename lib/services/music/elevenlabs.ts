/**
 * ElevenLabs Music (PRD 0005 §5.3) — POST https://api.elevenlabs.io/v1/music
 *
 * Uses a music_v1 `composition_plan` rather than a free-text prompt so the
 * lyrics are sung line-for-line and the plan we send is fully inspectable
 * (it's stored with the song for the future open-it-up "Recipe" layer).
 */

import { parseLyricSections } from '@/lib/services/song/sections';
import { MusicProviderError, type MusicProvider } from './types';

const MODEL_ID = 'music_v1';
const OUTPUT_FORMAT = 'mp3_44100_128';
const NEGATIVE_STYLES = ['explicit lyrics', 'aggressive', 'scary', 'dark', 'screaming'];

function splitStyles(stylePrompt: string): string[] {
  return stylePrompt
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

export function buildElevenLabsPlan(lyrics: string, stylePrompt: string, durationSec: number) {
  const sections = parseLyricSections(lyrics).slice(0, 8);
  const total = Math.round(durationSec * 1000);
  const per = Math.max(3000, Math.floor(total / Math.max(1, sections.length)));
  return {
    positive_global_styles: splitStyles(stylePrompt),
    negative_global_styles: NEGATIVE_STYLES,
    sections: sections.map((s) => ({
      section_name: s.name.slice(0, 100),
      positive_local_styles: [],
      negative_local_styles: [],
      duration_ms: Math.min(120000, per),
      lines: s.lines.slice(0, 30),
    })),
  };
}

export function createElevenLabsProvider(apiKey: string): MusicProvider {
  return {
    id: 'elevenlabs',
    async generate({ lyrics, stylePrompt, durationSec }) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const plan = buildElevenLabsPlan(lyrics, stylePrompt, durationSec);
      const body = { composition_plan: plan, model_id: MODEL_ID, seed, respect_sections_durations: false };

      const res = await fetch(`https://api.elevenlabs.io/v1/music?output_format=${OUTPUT_FORMAT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(180_000),
      });
      if (!res.ok) {
        // Body may contain a validation detail; log length-limited, never the key.
        const detail = (await res.text().catch(() => '')).slice(0, 300);
        throw new MusicProviderError(`ElevenLabs HTTP ${res.status}: ${detail}`, res.status);
      }
      const audio = new Uint8Array(await res.arrayBuffer());
      return {
        audio,
        mimeType: 'audio/mpeg',
        provider: 'elevenlabs',
        providerParams: {
          model_id: MODEL_ID,
          seed,
          output_format: OUTPUT_FORMAT,
          music_length_ms: Math.round(durationSec * 1000),
          song_id: res.headers.get('song-id') ?? res.headers.get('x-song-id') ?? null,
        },
        musicPromptSent: JSON.stringify(plan),
        durationSec,
      };
    },
  };
}
