import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

import { greyImage, markerImage, readPixels } from './fixtures';

async function download(page: Page, action: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()]);
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path())!) };
}

async function subjectOnGreen() {
  const subject = await sharp({
    create: { width: 80, height: 80, channels: 3, background: '#ff0000' },
  })
    .png()
    .toBuffer();
  const buffer = await sharp({
    create: { width: 200, height: 200, channels: 3, background: '#00aa00' },
  })
    .composite([{ input: subject, left: 60, top: 60 }])
    .png()
    .toBuffer();
  return { name: 'product.png', mimeType: 'image/png', buffer };
}

test.describe('remove background', () => {
  test('clears a plain backdrop and keeps the subject', async ({ page }) => {
    await page.goto('/image/background');
    await page.setInputFiles('input[type=file]', await subjectOnGreen());
    await expect(page.locator('canvas')).toBeVisible();
    const file = await download(page, () => page.getByRole('button', { name: 'Download PNG' }).click());
    expect(file.name).toBe('product-cutout.png');
    const { data, info } = await sharp(file.bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([200, 200]);
    const alpha = (x: number, y: number) => data[(y * info.width + x) * info.channels + 3];
    expect(alpha(2, 2)).toBe(0);
    expect(alpha(100, 100)).toBe(255);
    expect([data[(100 * 200 + 100) * 4], data[(100 * 200 + 100) * 4 + 1], data[(100 * 200 + 100) * 4 + 2]]).toEqual([
      255, 0, 0,
    ]);
  });
});

test.describe('upscale', () => {
  test('doubles both sides', async ({ page }) => {
    await page.goto('/image/upscale');
    await page.setInputFiles('input[type=file]', await greyImage(120, 80));
    await expect(page.getByText('Saves as 240×160 px')).toBeVisible();
    const file = await download(page, () => page.getByRole('button', { name: 'Download image' }).click());
    expect(file.name).toBe('grey-2x.jpg');
    const meta = await sharp(file.bytes).metadata();
    expect([meta.width, meta.height]).toEqual([240, 160]);
  });
});

test.describe('round corners & border', () => {
  test('grows the canvas by the default border', async ({ page }) => {
    await page.goto('/image/border');
    await page.setInputFiles('input[type=file]', await markerImage());
    await expect(page.locator('canvas')).toBeVisible();
    const file = await download(page, () => page.getByRole('button', { name: 'Download image' }).click());
    expect(file.name).toBe('marker-framed.png');
    const meta = await sharp(file.bytes).metadata();
    expect([meta.width, meta.height]).toEqual([332, 232]);
  });
});

test.describe('meme', () => {
  test('draws captions and keeps the original size', async ({ page }) => {
    await page.goto('/image/meme');
    await page.setInputFiles('input[type=file]', await markerImage());
    await page.getByPlaceholder('TOP TEXT').fill('TOP LINE');
    await page.getByPlaceholder('BOTTOM TEXT').fill('BOTTOM LINE');
    const file = await download(page, () => page.getByRole('button', { name: 'Download image' }).click());
    expect(file.name).toBe('marker-meme.png');
    const image = await readPixels(file.bytes);
    expect([image.width, image.height]).toEqual([300, 200]);
  });
});

test.describe('QR code', () => {
  test('builds a square PNG from typed text', async ({ page }) => {
    await page.goto('/image/qr');
    await page.getByLabel('Text or URL to encode').fill('https://www.filemite.com');
    await expect(page.getByAltText('QR code preview')).toBeVisible();
    const file = await download(page, () => page.getByRole('button', { name: 'Download PNG' }).click());
    expect(file.name).toBe('qr-code.png');
    const meta = await sharp(file.bytes).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(meta.height);
    expect(meta.width).toBeGreaterThan(100);
  });
});

test.describe('optimize SVG', () => {
  test('strips comments and downloads a smaller file', async ({ page }) => {
    const svg = `<?xml version="1.0"?>
      <!-- editor junk -->
      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">
        <rect x="0" y="0" width="10" height="10"/>
      </svg>`;
    await page.goto('/image/svg');
    await page.setInputFiles('input[type=file]', {
      name: 'icon.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(svg),
    });
    await page.getByRole('button', { name: 'Optimize SVG' }).click();
    const file = await download(page, () => page.getByRole('button', { name: 'Download SVG' }).click());
    expect(file.name).toBe('icon.svg');
    const text = file.bytes.toString('utf8');
    expect(text).toContain('<svg');
    expect(text).not.toContain('editor junk');
    expect(text).not.toContain('<?xml');
    expect(file.bytes.byteLength).toBeLessThan(Buffer.byteLength(svg));
  });
});

test.describe('image to text', () => {
  test('reads English from a rendered word', async ({ page }) => {
    test.setTimeout(90_000);
    const buffer = await sharp({
      text: { text: 'HELLO', width: 400, height: 120, rgba: true },
    })
      .png()
      .toBuffer();
    await page.goto('/image/ocr');
    await page.setInputFiles('input[type=file]', { name: 'hello.png', mimeType: 'image/png', buffer });
    await page.getByRole('button', { name: 'Extract text' }).click();
    await expect(page.getByLabel('Extracted text')).toHaveValue(/HELLO/i, { timeout: 60_000 });
  });
});
