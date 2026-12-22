import { test, expect } from '@playwright/test';

test('DisasterSupply dispatches supplies, handles stock errors, confirms delivery, and persists across reload', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DisasterSupply' })).toBeVisible();
  await expect(page.getByText('Depot Stock Levels')).toBeVisible();

  const zone = `E2E Shelter ${Date.now()}`;
  await page.getByLabel('Affected Zone').fill(zone);
  await page.getByLabel('Units').fill('5000');
  await page.getByRole('button', { name: 'Allocate & Dispatch' }).click();
  await expect(page.getByRole('alert')).toContainText('Insufficient relief stock');

  await page.getByLabel('Units').fill('5');
  await page.getByRole('button', { name: 'Allocate & Dispatch' }).click();
  await expect(page.getByRole('status')).toContainText(`Dispatched 5 units to ${zone}.`);

  await page.reload();
  await expect(page.getByText(zone).first()).toBeVisible();
  await page.getByRole('button', { name: 'Confirm Proof of Delivery' }).first().click();
  await expect(page.getByRole('status')).toContainText('marked DELIVERED');
  await page.screenshot({ path: '../test-results/disastersupply-desktop.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '../test-results/disastersupply-mobile.png', fullPage: true });
  expect(consoleErrors).toEqual([]);
});
