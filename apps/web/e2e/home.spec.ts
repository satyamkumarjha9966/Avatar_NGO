import { test, expect } from '@playwright/test';

test('homepage loads with hero section', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Avataar/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('navigation links are present', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Donate|दान/i })).toBeVisible();
});
