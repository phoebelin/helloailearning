import { expect, test } from '@playwright/test';

test.describe('Pricing page', () => {
  test('is linked from the landing nav and shows both audiences', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByText('Try it')).toHaveCount(0);
    await nav.getByRole('link', { name: 'Pricing' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Pricing' })).toBeVisible();

    await expect(page.getByRole('article', { name: 'Free' })).toContainText('1 AI lesson');
    await expect(page.getByRole('article', { name: 'Plus' })).toContainText('$5.99');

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
    const join = page.getByRole('article', { name: 'Plus' }).getByRole('button', { name: 'Join the waitlist' });
    await expect(async () => {
      await join.click();
      await page.waitForURL('/', { timeout: 2_000 });
    }).toPass();
    await expect(page.getByTestId('waitlist-form-hero').getByLabel('Parent email')).toBeFocused();
  });
});
