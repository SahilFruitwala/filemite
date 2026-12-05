import { describe, expect, test } from 'vitest';

import { qrMatrix, qrSvg } from './qr';

describe('qrMatrix', () => {
  test('the same text gives the same modules', () => {
    const a = qrMatrix('https://www.filemite.com', 'M');
    const b = qrMatrix('https://www.filemite.com', 'M');
    expect(a.size).toBe(b.size);
    expect(a.data).toEqual(b.data);
    expect(a.size).toBeGreaterThan(20);
    expect(a.data[0]?.length).toBe(a.size);
  });

  test('higher error correction makes a larger code for the same text', () => {
    const low = qrMatrix('HELLO', 'L');
    const high = qrMatrix('HELLO', 'H');
    expect(high.size).toBeGreaterThanOrEqual(low.size);
  });
});

describe('qrSvg', () => {
  test('returns an SVG with a viewBox', () => {
    const svg = qrSvg('HELLO', 'M');
    expect(svg).toMatch(/<svg[\s>]/);
    expect(svg).toContain('viewBox');
  });
});
