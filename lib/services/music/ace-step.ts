/**
 * ACE-Step via fal.ai (PRD 0005 §5.3). Open source, ~8x cheaper than ElevenLabs,
 * and exposes the real knobs (seed, steps, guidance) the open-it-up layers will
 * map onto. Enable with MUSIC_PROVIDER=ace-step + FAL_KEY.
 * Override the model id with FAL_ACE_STEP_ENDPOINT (e.g. a v1.5 endpoint).
 */

import { MusicProviderError, type MusicProvider } from './types';

interface FalAceStepResponse {
  audio?: { url: string; content_type?: string };
  seed?: number;
}

const DEFAULT_PARAMS = {
  number_of_steps: 27,
  scheduler: 'euler',
  guidance_type: 'apg',
  guidance_scale: 15,
  lyric_guidance_scale: 1.5,
  tag_guidance_scale: 5,
} as const;

export function createAceStepProvider(apiKey: string, endpoint: string): MusicProvider {
  return {
    id: 'ace-step',
    async generate({ lyrics, stylePrompt, durationSec }) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const input = {
        tags: stylePrompt,
        lyrics,
        duration: durationSec,
        seed,
        enable_safety_checker: true,
        ...DEFAULT_PARAMS,
      };
      const res = await fetch(`https://fal.run/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Key ${apiKey}` },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(180_000),
      });
      if (!res.ok) {
        const detail = (await res.text().catch(() => '')).slice(0, 300);
        throw new MusicProviderError(`fal ACE-Step HTTP ${res.status}: ${detail}`, res.status);
      }
      const data = (await res.json()) as FalAceStepResponse;
      if (!data.audio?.url) throw new MusicProviderError('fal ACE-Step: no audio in response');

      // Fetch the file server-side so the client gets bytes (fal URLs aren't guaranteed long-lived).
      const audioRes = await fetch(data.audio.url, { signal: AbortSignal.timeout(60_000) });
      if (!audioRes.ok) throw new MusicProviderError(`fal audio download HTTP ${audioRes.status}`);
      const audio = new Uint8Array(await audioRes.arrayBuffer());

      return {
        audio,
        mimeType: data.audio.content_type || audioRes.headers.get('content-type') || 'audio/wav',
        provider: 'ace-step',
        providerParams: { endpoint, duration: durationSec, seed: data.seed ?? seed, ...DEFAULT_PARAMS },
        musicPromptSent: JSON.stringify({ tags: input.tags, lyrics: input.lyrics }),
        durationSec,
      };
    },
  };
}
