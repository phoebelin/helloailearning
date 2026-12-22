import { test, expect, type Page } from '@playwright/test';

/**
 * Landing page (PRD 0007): load / → pick a song idea → tap a guess → the lyric
 * grows → join the waitlist (API mocked). Also checks the scripted demos and
 * that nothing but the waitlist POST leaves the page.
 */

async function mockWaitlist(page: Page) {
  const bodies: unknown[] = [];
  await page.route('**/api/waitlist', async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
  });
  return bodies;
}

test.describe('Landing page', () => {
  test('try the Song Lab demo, then join the waitlist', async ({ page }) => {
    const apiCalls: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/')) apiCalls.push(r.url());
    });
    const bodies = await mockWaitlist(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('actually do together.');
    const heroForm = page.getByTestId('waitlist-form-hero');
    await expect(heroForm).toBeInViewport();

    // Pick a song idea: the lyric starts empty and the parent is asked to guess.
    const tryIt = page.locator('#try');
    await tryIt.getByRole('button', { name: 'a calm song about the ocean' }).click();
    await expect(tryIt.getByRole('button', { name: 'a calm song about the ocean' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('try-word')).toHaveCount(0);
    await expect(page.getByTestId('parent-prompt')).toContainText('Which word do you think');

    // Three guesses with percentages; tap the top one and the lyric grows.
    const guesses = page.getByTestId('try-guesses').getByRole('button');
    await expect(guesses).toHaveCount(3);
    await expect(guesses.first()).toContainText('%');
    const top = (await guesses.first().locator('span').first().innerText()).trim();
    await guesses.first().click();
    await expect(page.getByTestId('try-word')).toHaveCount(1);
    await expect(page.getByTestId('try-lyric')).toContainText(top[0].toUpperCase() + top.slice(1));
    await expect(page.getByTestId('parent-prompt')).toContainText('is its top guess?');

    // "Asked it" toggles, and resets when the lyric changes.
    const asked = page.getByTestId('parent-prompt').getByRole('button');
    await asked.click();
    await expect(asked).toHaveAttribute('aria-pressed', 'true');
    await guesses.nth(1).click();
    await expect(page.getByTestId('try-word')).toHaveCount(2);
    await expect(asked).toHaveAttribute('aria-pressed', 'false');

    // Let it finish writes to the end; Start over clears it.
    await tryIt.getByRole('button', { name: 'Let it finish' }).click();
    await expect(page.getByTestId('try-ended')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('parent-prompt')).toContainText('Is that what you would have written?');
    await tryIt.getByRole('button', { name: 'Start over' }).click();
    await expect(page.getByTestId('try-word')).toHaveCount(0);

    // Join from the hero: email only, and success shows in both places.
    await heroForm.getByLabel('Parent email').fill('parent@example.com');
    await heroForm.getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(page.getByTestId('waitlist-success-hero')).toHaveText("You're on the list. See you at the table.");
    await expect(page.getByTestId('waitlist-success-cta')).toBeVisible();
    await expect(page.getByTestId('cta-monsters')).toHaveAttribute('data-joined', 'true');
    expect(bodies).toEqual([{ email: 'parent@example.com' }]);

    // The demos never call the network: the only API call is the waitlist POST.
    expect(apiCalls.every((u) => u.includes('/api/waitlist'))).toBe(true);
  });

  test('shows API errors inline', async ({ page }) => {
    await page.route('**/api/waitlist', (route) =>
      route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid email format' }) }),
    );
    await page.goto('/');
    const cta = page.getByTestId('waitlist-form-cta');
    await cta.getByLabel('Parent email').fill('not-an-email');
    await cta.getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(page.locator('#join').getByRole('alert')).toHaveText('Invalid email format');
    await expect(page.getByTestId('waitlist-form-hero')).toBeVisible();
  });

  test('scripted demos: create tabs, Zhorai and share', async ({ page }) => {
    await page.goto('/');

    // Create: Story pages, then Animation plays.
    await page.getByRole('tab', { name: 'Story' }).click();
    const story = page.getByTestId('create-story');
    await expect(story).toContainText('Page 1 of 3');
    await story.getByRole('button', { name: 'Next page →' }).click();
    await story.getByRole('button', { name: 'Next page →' }).click();
    await expect(story).toContainText('Page 3 of 3');
    await expect(story.getByRole('button', { name: 'Start again' })).toBeVisible();
    await page.getByRole('tab', { name: 'Animation' }).click();
    await page.getByTestId('create-anim').getByRole('button', { name: 'Play the film' }).click();
    await expect(page.getByTestId('anim-walker')).toHaveAttribute('data-playing', 'true');

    // Zhorai: the sentences first; the button opens the brain and scrolls to it
    // inside the browser window, which keeps its height.
    const screen = page.getByTestId('zhorai-screen');
    const mind = page.getByTestId('zhorai-mind');
    await expect(page.getByTestId('zhorai-sentences').getByRole('listitem')).toHaveCount(4);
    await expect(mind).toHaveCount(0);
    const closedHeight = (await screen.boundingBox())!.height;
    await screen.getByRole('button', { name: "Show Zhorai's brain" }).click();
    await expect(mind.getByText('fish', { exact: true })).toBeInViewport({ ratio: 1 });
    expect((await screen.boundingBox())!.height).toBe(closedHeight);
    await mind.getByText('fish', { exact: true }).click();
    await expect(mind.getByText('Dolphins eat fish.')).toBeVisible();
    await screen.getByRole('button', { name: "Hide Zhorai's brain" }).click();
    await expect(mind).toHaveCount(0);

    // Share: send to Grandma → message, then a reply; switching resets.
    await page.getByRole('button', { name: 'Send to Grandma' }).click();
    await expect(page.getByTestId('share-phone')).toContainText('Loretta sent you a song');
    await expect(page.getByTestId('share-reply')).toContainText('How did the AI know', { timeout: 5_000 });
    await page.getByRole('button', { name: 'Best friend' }).click();
    await expect(page.getByTestId('share-phone')).toContainText("Maya's tablet");
    await expect(page.getByTestId('share-reply')).toHaveCount(0);
  });

  test('nav button focuses the hero form', async ({ page }) => {
    await page.goto('/');
    await page.locator('#impact').scrollIntoViewIfNeeded();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(page.getByTestId('waitlist-form-hero').getByLabel('Parent email')).toBeFocused();
  });
});
