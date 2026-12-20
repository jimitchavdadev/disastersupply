import { test, expect } from '@playwright/test';

test('DisasterSupply dispatches emergency supplies and confirms delivery', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DisasterSupply' })).toBeVisible();
  await expect(page.getByText('Active Relief Dispatches')).toBeVisible();

  await page.getByRole('button', { name: 'Allocate & Dispatch' }).click();
  await expect(page.getByText('Dispatched 50 units to River Delta Shelter.')).toBeVisible();
});
