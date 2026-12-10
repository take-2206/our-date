const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixtures/layout.html');
});

test('floating action stays above the bottom navigation', async ({ page }) => {
  const fab = await page.locator('.fab').boundingBox();
  const nav = await page.locator('.tb').boundingBox();
  expect(fab).not.toBeNull();
  expect(nav).not.toBeNull();
  expect(fab.y + fab.height).toBeLessThanOrEqual(nav.y - 8);
});

test('layout has no horizontal overflow', async ({ page }) => {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});

test('modal traps focus, closes with Escape, and restores focus', async ({ page }) => {
  await page.evaluate(() => {
    document.getElementById('open-dialog').focus();
    const modal = document.createElement('div');
    modal.className = 'mod';
    modal.dataset.a = 'close';
    modal.innerHTML = '<section class="card" role="dialog" aria-modal="true" aria-label="Example"><button id="first">First</button><button id="last">Last</button></section>';
    modal.addEventListener('click', (event) => {
      if (event.target === modal || event.target.closest('[data-a="close"]')) modal.remove();
    });
    document.body.append(modal);
  });
  await expect(page.locator('#first')).toBeFocused();
  await page.locator('#last').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#first')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(page.locator('#open-dialog')).toBeFocused();
});
