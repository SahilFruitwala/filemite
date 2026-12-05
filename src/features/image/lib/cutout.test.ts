import { describe, expect, test } from 'vitest';

import {
  edgeBackground,
  featherAlpha,
  removeBackground,
  rgbDistance,
  toleranceDistance,
} from './cutout';
import type { Pixels } from './pixel-ops';

function solid(width: number, height: number, r: number, g: number, b: number, a = 255): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return { data, width, height };
}

const alphaAt = (image: Pixels, x: number, y: number) => image.data[(y * image.width + x) * 4 + 3];

describe('rgbDistance', () => {
  test('is zero for the same colour and the diagonal of the cube for black–white', () => {
    expect(rgbDistance([10, 20, 30], [10, 20, 30])).toBe(0);
    expect(rgbDistance([0, 0, 0], [255, 255, 255])).toBeCloseTo(Math.sqrt(3 * 255 * 255));
  });

  test('tolerance 0 is a hard match and 100 covers black–white', () => {
    expect(toleranceDistance(0)).toBe(0);
    expect(toleranceDistance(100)).toBeCloseTo(rgbDistance([0, 0, 0], [255, 255, 255]));
  });
});

describe('edgeBackground', () => {
  test('averages the border, ignoring a different colour in the middle', () => {
    const image = solid(5, 5, 0, 0, 255);
    // Centre pixel red.
    const i = (2 * 5 + 2) * 4;
    image.data[i] = 255;
    image.data[i + 1] = 0;
    image.data[i + 2] = 0;
    expect(edgeBackground(image)).toEqual([0, 0, 255]);
  });
});

describe('removeBackground', () => {
  test('clears the blue frame and keeps a red subject that does not touch the edge', () => {
    const image = solid(8, 8, 0, 0, 255);
    for (let y = 2; y < 6; y++) {
      for (let x = 2; x < 6; x++) {
        const i = (y * 8 + x) * 4;
        image.data[i] = 255;
        image.data[i + 1] = 0;
        image.data[i + 2] = 0;
      }
    }
    removeBackground(image, [0, 0, 255], 10);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 7, 7)).toBe(0);
    expect(alphaAt(image, 3, 3)).toBe(255);
    expect(image.data[(3 * 8 + 3) * 4]).toBe(255);
  });

  test('does not punch through a red island of the same colour as an interior match', () => {
    const image = solid(6, 6, 200, 0, 0);
    // Blue only on the border; interior stays red.
    for (let x = 0; x < 6; x++) {
      for (const y of [0, 5]) {
        const i = (y * 6 + x) * 4;
        image.data[i] = 0;
        image.data[i + 1] = 0;
        image.data[i + 2] = 255;
      }
    }
    for (let y = 1; y < 5; y++) {
      for (const x of [0, 5]) {
        const i = (y * 6 + x) * 4;
        image.data[i] = 0;
        image.data[i + 1] = 0;
        image.data[i + 2] = 255;
      }
    }
    removeBackground(image, [0, 0, 255], 10);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 2, 2)).toBe(255);
  });
});

describe('featherAlpha', () => {
  test('a hole next to an opaque pixel pulls that pixel’s alpha down', () => {
    const image = solid(3, 1, 0, 0, 0);
    image.data[3] = 0;
    featherAlpha(image, 1);
    expect(image.data[7]).toBeLessThan(255);
    expect(image.data[7]).toBeGreaterThan(0);
  });
});
