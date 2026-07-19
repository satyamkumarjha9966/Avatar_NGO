import { test, expect } from '@playwright/test';

test('login page renders', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /login|sign in/i })).toBeVisible();
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
});

test('forgot password page renders', async ({ page }) => {
  await page.goto('/forgot-password');
  await expect(page.getByRole('heading', { name: /forgot password/i })).toBeVisible();
  await expect(page.getByLabel(/email/i)).toBeVisible();
});

test('campaigns page loads', async ({ page }) => {
  await page.goto('/campaigns');
  await expect(page.getByRole('heading', { name: /crowdfunding/i })).toBeVisible();
});

test('donate page loads', async ({ page }) => {
  await page.goto('/donate');
  await expect(page.getByLabel(/donation amount/i)).toBeVisible();
});
