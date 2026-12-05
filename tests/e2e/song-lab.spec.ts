import { test, expect } from '@playwright/test';

/**
 * Song Lab (PRD 0006, Phase 1): load → type a prompt → write lyrics → play the song.
 * Everything runs in the browser; no network calls to mock.
 */
test.describe('Song Lab', () => {
  test('a prompt flows through every making card and the song plays', async ({ page }) => {
    const apiCalls: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/')) apiCalls.push(r.url());
    });

    await page.goto('/song-lab');
    await expect(page.getByRole('heading', { name: 'How a song gets made' })).toBeVisible();
    await expect(page.getByTestId('sl-wires')).toBeVisible();

    // Type a prompt: the "picked up" line, planner spec and lyrics all follow it.
    await page.getByTestId('sl-prompt').fill('a fast birthday party song with synth');
    const noticed = page.getByTestId('sl-noticed');
    await expect(noticed).toContainText('a birthday party');
    await expect(noticed).toContainText('speed: fast');
    await expect(page.getByTestId('sl-spec')).toContainText('140 beats a minute');
    await expect(page.getByTestId('sl-spec')).toContainText('from your prompt');

    // Write lyrics from scratch: pick a bar, let it pick, then write the rest.
    const lyrics = page.locator('[data-card="lyrics"]');
    await lyrics.getByRole('button', { name: 'Start over' }).click();
    await expect(page.getByTestId('sl-lyric')).toHaveText('');
    await page.getByTestId('sl-lyric-bars').getByRole('button').first().click();
    await lyrics.getByRole('button', { name: 'Let it pick' }).click();
    await lyrics.getByRole('button', { name: 'Write the rest' }).click();
    await expect(page.getByTestId('sl-lyric-bars')).toContainText('It guessed “the end.”', { timeout: 10_000 });
    const words = (await page.getByTestId('sl-lyric').innerText()).trim();
    expect(words.length).toBeGreaterThan(0);
    await expect(page.getByTestId('sl-karaoke')).not.toContainText('Write some lyrics first');

    // Play the song: the button flips to Stop, then back when it ends.
    const play = page.getByTestId('sl-play-song');
    await play.click();
    await expect(play).toHaveText('Stop');
    await expect(play).toHaveText('Play your song', { timeout: 10_000 });

    expect(apiCalls).toEqual([]);
  });

  test('How it learned opens the learning lane and jumps to the right card', async ({ page }) => {
    await page.goto('/song-lab');
    await page.getByTestId('sl-toggle-learning').click();
    await expect(page.locator('[data-card="learnCompress"]')).toBeHidden();
    await page.locator('[data-card="decoder"]').getByRole('button', { name: 'How it learned' }).click();
    const target = page.locator('[data-card="learnCompress"]');
    await expect(target).toBeVisible();
    await expect(target).toHaveClass(/sl-active/);
  });
});
