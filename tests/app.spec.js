const { test, expect } = require('@playwright/test');

test('application boots without a browser error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('LoveSync');
  await expect(page.locator('#app')).not.toBeEmpty();
  await expect(page.locator('body')).toBeVisible();
  expect(errors).toEqual([]);
});
