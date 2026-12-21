import { test, expect } from '@playwright/test';

test.describe('Waitlist API Verification', () => {
  test('Homepage waitlist posts the parent email only', async ({ page }) => {
    // The Notion call happens server-side, so mock our own API route and check
    // what the landing page sends (PRD 0007: one-step form, email only).
    const bodies: unknown[] = [];
    await page.route('**/api/waitlist', async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    });

    await page.goto('/');
    const form = page.getByTestId('waitlist-form-hero');
    await form.getByLabel('Parent email').fill('test.parent@example.com');
    await form.getByRole('button', { name: 'Join the waitlist' }).click();

    await expect(page.getByTestId('waitlist-success-hero')).toBeVisible();
    expect(bodies).toEqual([{ email: 'test.parent@example.com' }]);
  });

  test('Verify "For parents and guardians" text is visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);
    
    // Small print sits under the hero form (no click needed since PRD 0007)
    await expect(page.getByTestId('waitlist-form-hero').locator('xpath=..').getByText('For parents and guardians')).toBeVisible();
  });

  test('Verify privacy policy link is visible and works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);
    
    // Should see the hero's privacy policy link
    const privacyLink = page.locator('a[href="/privacy"]').first();
    await expect(privacyLink).toBeVisible();
    
    // Click the link
    await privacyLink.click();
    await page.waitForTimeout(1000);
    
    // Should navigate to privacy page
    expect(page.url()).toContain('/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The short version' })).toBeVisible();
  });
});
