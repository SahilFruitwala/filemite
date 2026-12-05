import { expect, test } from '@playwright/test';

test('Spanish pages render under /es with prefixed links', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));

  await page.goto('/es');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Herramientas de PDF');

  await page.getByRole('link', { name: 'Unir PDF' }).first().click();
  await expect(page).toHaveURL(/\/es\/pdf\/merge$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unir PDF');
  await expect(page).toHaveTitle(/Unir archivos PDF/);
  expect(errors).toEqual([]);
});

test('the language switcher round-trips and keeps the page', async ({ page }) => {
  await page.goto('/es/pdf/merge');
  await page.getByLabel('Idioma').selectOption('en');
  await expect(page).toHaveURL(/\/pdf\/merge$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merge PDF');

  await page.getByLabel('Language').selectOption('es');
  await expect(page).toHaveURL(/\/es\/pdf\/merge$/);
});

test('translated pages declare language alternates; untranslated ones canonical to English', async ({ page }) => {
  await page.goto('/es/image/compress');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.filemite.com/es/image/compress');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'https://www.filemite.com/image/compress');
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);

  await page.goto('/es/about');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.filemite.com/about');
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
});

test.describe('language detection', () => {
  test.use({ locale: 'de-DE' });

  test('a first visit follows the browser language, and an explicit choice sticks', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/de$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');

    await page.getByLabel('Sprache').selectOption('en');
    await expect(page).toHaveURL(/localhost:\d+\/$/);

    // The choice is remembered, so detection no longer applies.
    await page.goto('/pdf/merge');
    await expect(page).toHaveURL(/\/pdf\/merge$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('pages that exist only in English are never redirected', async ({ page }) => {
    await page.goto('/about');
    await expect(page).toHaveURL(/\/about$/);
  });
});
