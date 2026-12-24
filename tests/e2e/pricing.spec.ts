import { expect, test } from '@playwright/test';

test.describe('Pricing page', () => {
  test('is linked from the landing nav and shows both audiences', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByText('Try it')).toHaveCount(0);
    await nav.getByRole('link', { name: 'Pricing' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Pricing' })).toBeVisible();

    const free = page.getByRole('article', { name: 'Free' });
    await expect(free).toContainText('$0');
    await expect(free).toContainText('2 starter creations');
    await expect(free).toContainText('2 AI lessons (Teach Zhorai and Find the Secret Rule)');
    const plus = page.getByRole('article', { name: 'Family Plus' });
    await expect(plus).toContainText('$9.99');
    await expect(plus).toContainText('/month for up to 3 kids (or $79/year)');
    await expect(plus).toContainText('40 creation credits/month');
    await expect(plus).toContainText('short films coming soon');
    await expect(page.getByRole('row', { name: /Creation allowance/ })).toContainText('40 credits/month');
    await expect(page.getByRole('row', { name: /Kids included/ })).toContainText('Up to 3');
    await expect(page.getByText('1 credit makes a story, and 2 credits make a song.')).toBeVisible();
    await expect(page.locator('.landing')).not.toContainText(/token/i);

    // Retried because the page can be visible before it is interactive.
    const schools = page.getByRole('tab', { name: 'For schools' });
    await expect(async () => {
      await page.getByRole('tab', { name: 'For families' }).press('ArrowRight');
      await expect(schools).toBeFocused({ timeout: 500 });
    }).toPass();
    await expect(page.getByRole('link', { name: 'Contact us' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  });

  test('plan buttons lead to the waitlist form', async ({ page }) => {
    await page.goto('/pricing');
    const join = page.getByRole('article', { name: 'Family Plus' }).getByRole('button', { name: 'Join the waitlist' });
    await expect(async () => {
      await join.click();
      await page.waitForURL('/', { timeout: 2_000 });
    }).toPass();
    await expect(page.getByTestId('waitlist-form-hero').getByLabel('Parent email')).toBeFocused();
  });
});
