import { expect, test } from '@playwright/test';

import { greyImage } from './fixtures';

test.describe('tool chaining', () => {
  test('a resize result can be sent to compress without re-uploading', async ({ page }) => {
    await page.goto('/image/resize');
    await page.setInputFiles('input[type=file]', await greyImage(400, 300));
    await page.getByRole('button', { name: 'Half size' }).click();
    await page.getByRole('button', { name: 'Resize to 200×150' }).click();
    await expect(page.getByRole('heading', { name: 'Resized to 200×150' })).toBeVisible();

    const nextCompress = page.getByRole('link', { name: /Next: Compress/ });
    await expect(nextCompress).toBeVisible();
    await expect(page.getByRole('link', { name: /Next: Convert/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Next: Crop/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Next: Resize/ })).toHaveCount(0);

    await nextCompress.click();
    await expect(page).toHaveURL(/\/image\/compress$/);
    await expect(page.getByText('Using the result from Resize')).toBeVisible();
    await expect(page.getByText('grey-200x150.jpg')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Drop images to compress' })).toHaveCount(0);
  });

  test('a converted image can be sent to resize in memory', async ({ page }) => {
    await page.goto('/image/convert');
    await page.setInputFiles('input[type=file]', await greyImage(200, 100));
    await page.getByRole('radio', { name: 'WebP' }).click();
    await page.getByRole('button', { name: 'Convert 1 image' }).click();
    await expect(page.getByRole('heading', { name: 'All converted' })).toBeVisible();

    await page.getByRole('link', { name: /Next: Resize/ }).click();
    await expect(page).toHaveURL(/\/image\/resize$/);
    await expect(page.getByText('Using the result from Convert')).toBeVisible();
    await expect(page.getByText('grey.webp')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Choose an image to resize' })).toHaveCount(0);
  });

  test('a modified click leaves nothing behind for the next page', async ({ page }) => {
    await page.goto('/image/resize');
    await page.setInputFiles('input[type=file]', await greyImage(400, 300));
    await page.getByRole('button', { name: 'Half size' }).click();
    await page.getByRole('button', { name: 'Resize to 200×150' }).click();
    await expect(page.getByRole('heading', { name: 'Resized to 200×150' })).toBeVisible();

    const popup = page.context().waitForEvent('page');
    await page.getByRole('link', { name: /Next: Compress/ }).click({ modifiers: ['ControlOrMeta'] });
    await (await popup).close();

    await page.goto('/image/convert');
    await expect(page.getByText(/Using the result from/)).toHaveCount(0);
    await expect(page.getByText('grey-200x150.jpg')).toHaveCount(0);
  });
});
