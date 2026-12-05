import { describe, expect, test } from 'vitest';

import { unsharp, upscaleSize } from './upscale';

describe('upscaleSize', () => {
  test('doubles and quadruples when the result fits', () => {
    expect(upscaleSize(100, 50, 2)).toEqual({ width: 200, height: 100, scale: 2 });
    expect(upscaleSize(100, 50, 4)).toEqual({ width: 400, height: 200, scale: 4 });
  });

  test('reduces the scale so the longest side stays at the cap', () => {
    const out = upscaleSize(5000, 4000, 2, 8192);
    expect(out.width).toBe(8192);
    expect(out.height).toBe(Math.round(4000 * (8192 / 5000)));
    expect(out.scale).toBeCloseTo(8192 / 5000);
  });
});

describe('unsharp', () => {
  test('amount 0 leaves pixels alone', () => {
    const data = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255, 70, 80, 90, 255]);
    const before = new Uint8ClampedArray(data);
    unsharp(data, 3, 1, 0);
    expect(data).toEqual(before);
  });

  test('a contrast edge gets stronger in the middle pixel', () => {
    const width = 5;
    const height = 5;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % width;
      const v = x < 2 ? 64 : 192;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    const before = data[(2 * width + 2) * 4];
    unsharp(data, width, height, 1);
    expect(data[(2 * width + 2) * 4 + 3]).toBe(255);
    expect(data[(2 * width + 2) * 4]).toBeGreaterThan(before);
  });
});
