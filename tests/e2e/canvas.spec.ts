import { test, expect } from '@playwright/test';

/**
 * Canvas (PRD 0005): load /canvas → Zhorai greets → choose Create a song →
 * input card appears. Song API routes are mocked so no keys or cost are needed.
 */
test.describe('Canvas', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/song/lyrics', (route) =>
      route.fulfill({
        json: {
          title: 'Dancing Trees',
          lyrics: '[verse]\nLeaves go round\n[chorus]\nDance dance',
          stylePrompt: 'bouncy pop',
          logprobs: null,
          provider: 'mock',
          model: 'mock',
        },
      })
    );
    await page.route('**/api/song/generate', (route) =>
      route.fulfill({
        json: {
          // 44-byte silent WAV header, base64
          audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=',
          mimeType: 'audio/wav',
          provider: 'mock',
          providerParams: {},
          stylePrompt: 'bouncy pop, family-friendly',
          musicPromptSent: '{}',
          durationSec: 1,
        },
      })
    );
    await page.goto('/canvas');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('greets, shows the menu, and creates a song input card', async ({ page }) => {
    const bubble = page.getByTestId('zhorai-bubble');
    await expect(bubble).toHaveText('Hi!');
    await expect(bubble).toHaveText('What would you like to do today?', { timeout: 10_000 });

    const menu = page.getByTestId('canvas-menu');
    await expect(menu).toBeVisible();
    await expect(page.getByTestId('menu-choice-create-story')).not.toContainText('Coming soon');
    await expect(page.getByTestId('menu-choice-create-animation')).toContainText('Coming soon');

    await page.getByTestId('menu-choice-create-song').click();
    const input = page.getByTestId('song-input-card');
    await expect(input).toBeVisible();
    await expect(input.getByRole('heading', { name: 'Create a song' })).toBeVisible();

    // Menu stays on screen after choosing.
    await expect(menu).toBeVisible();
  });

  test('Teach toggle swaps the choices', async ({ page }) => {
    await expect(page.getByTestId('canvas-menu')).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Teach' }).click();
    await expect(page.getByTestId('menu-choice-teach-zhorai')).toBeVisible();
    await expect(page.getByTestId('menu-choice-create-song')).toHaveCount(0);
  });

  test('typing to Zhorai places cards or shows the options', async ({ page }) => {
    const ask = page.getByLabel('Tell Zhorai what you want to do');
    await expect(ask).toBeVisible({ timeout: 10_000 });
    const bubble = page.getByTestId('zhorai-bubble');

    await ask.fill('what is pizza');
    await ask.press('Enter');
    await expect(bubble).toContainText('I can’t help with that');

    await ask.fill('do something with AI');
    await ask.press('Enter');
    await expect(bubble).toContainText('what we can do with AI');

    await ask.fill('I want to make a song about my cat');
    await ask.press('Enter');
    await expect(page.getByTestId('song-input-card')).toBeVisible();

    await ask.fill('can I teach Zhorai?');
    await ask.press('Enter');
    await expect(page.locator('[data-testid="lesson-card"][data-lesson="zhorai"]')).toBeVisible();
  });

  test('old lesson URLs open the lesson as a canvas card that fits the card', async ({ page }) => {
    await page.goto('/lessons/how-machines-use-patterns');
    await expect(page).toHaveURL(/\/canvas$/);
    const dialog = page.getByRole('dialog', { name: 'Find the Secret Rule' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByRole('heading', { name: 'Meet Mori!' })).toBeVisible({ timeout: 15_000 });

    // Responsive, not scaled: nothing inside the lesson is wider than the card.
    const overflow = await page.getByTestId('lesson-host').evaluate((host) => {
      const hr = host.getBoundingClientRect();
      return [...host.querySelectorAll('*')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > hr.right + 1 || r.left < hr.left - 1);
      }).length;
    });
    expect(overflow).toBe(0);

    // Closing returns to the canvas, where the lesson stays as a card.
    await dialog.getByRole('button', { name: 'Close lesson' }).click();
    await expect(page.locator('[data-testid="lesson-card"][data-lesson="mori"]')).toBeVisible();
  });

  test('the /courses library opens lessons on the canvas', async ({ page }) => {
    await page.goto('/courses');
    await page.getByText('How machines update understanding with Pippy').click();
    await expect(page.getByRole('dialog', { name: 'Help Pippy' })).toBeVisible({ timeout: 15_000 });
  });

  test('prompt → song card, and the canvas survives a reload', async ({ page }) => {
    await expect(page.getByTestId('canvas-menu')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('menu-choice-create-song').click();
    await page.getByLabel('What should your song be about?').fill('trees dancing');
    await page.getByTestId('song-input-card').getByRole('button', { name: 'Create', exact: true }).click();

    const song = page.getByTestId('song-ready-card');
    await expect(song).toBeVisible();
    await expect(song.getByRole('heading', { name: 'Dancing Trees' })).toBeVisible();
    // The lightbulb lays Song Lab's cards onto the canvas (PRD 0006), seeded with the
    // song's prompt, and the view eases to its first card.
    await song.getByRole('button', { name: 'Open it up' }).click();
    const lab = page.getByTestId('song-lab-group');
    await expect(lab).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const prompt = lab.getByTestId('sl-prompt');
    await expect(prompt).toHaveValue('trees dancing');
    await expect
      .poll(async () => {
        const box = await lab.locator('[data-card="prompt"]').boundingBox();
        const vp = page.viewportSize()!;
        return !!box && box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height;
      })
      .toBe(true);
    // Nothing is stacked: the group sits clear of the song, and a new card goes into free space.
    const intersects = (a: { x: number; y: number; width: number; height: number } | null, b: typeof a) =>
      !!a && !!b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    await page.getByTestId('menu-choice-create-story').dispatchEvent('click');
    const story = page.getByTestId('canvas-card-story');
    await expect(story).toHaveCount(1);
    const [songBox, labBox, storyBox] = await Promise.all([
      page.getByTestId('canvas-card-song').boundingBox(),
      page.getByTestId('canvas-card-songLab').boundingBox(),
      story.boundingBox(),
    ]);
    expect(intersects(songBox, labBox)).toBe(false);
    expect(intersects(storyBox, labBox)).toBe(false);
    expect(intersects(storyBox, songBox)).toBe(false);
    await page.getByTestId('song-ready-card').getByRole('button', { name: 'Open it up' }).dispatchEvent('click');

    // "How it learned" pans the canvas to the learning card (it never scrolls the board).
    await lab.locator('[data-card="lyrics"]').getByRole('button', { name: 'How it learned' }).click();
    const learned = lab.locator('[data-card="learnWords"]');
    await expect(learned).toHaveClass(/sl-active/);
    await expect
      .poll(async () => {
        const box = await learned.boundingBox();
        const vp = page.viewportSize()!;
        return !!box && box.y >= 0 && box.y < vp.height && box.x >= 0 && box.x < vp.width;
      })
      .toBe(true);
    expect(await page.getByTestId('canvas-board').evaluate((b) => b.scrollTop + b.scrollLeft)).toBe(0);
    // Opening again focuses the same group instead of adding another (the song is off-screen now).
    await song.getByRole('button', { name: 'Open it up' }).dispatchEvent('click');
    await expect(page.getByTestId('song-lab-group')).toHaveCount(1);

    await page.reload();
    await expect(page.getByTestId('song-ready-card')).toBeVisible();
    // Song Lab stays on the canvas after a reload; its close button removes it.
    await expect(page.getByTestId('song-lab-group')).toBeVisible();
    // (The close button sits in the group's header, which may be off-screen on the canvas.)
    await page.getByTestId('song-lab-group').getByRole('button', { name: 'Close Song Lab' }).dispatchEvent('click');
    await expect(page.getByTestId('song-lab-group')).toHaveCount(0);
    // Returning visitors skip the greeting.
    await expect(page.getByTestId('canvas-menu')).toBeVisible({ timeout: 2_000 });
  });
});
