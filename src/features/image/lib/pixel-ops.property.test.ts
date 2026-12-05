/**
 * Property tests for the RGBA pixel operations. The fast box blur is checked
 * byte-for-byte against the original implementation (pixel-ops.reference.ts).
 */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { boxBlur, fillRect, pixelate, type Pixels, type Rect } from './pixel-ops';
import { referenceBoxBlur } from './pixel-ops.reference';

/** A small image with arbitrary bytes and a rectangle that lies inside it. */
const imageAndRect = fc
  .record({ width: fc.integer({ min: 1, max: 24 }), height: fc.integer({ min: 1, max: 24 }) })
  .chain(({ width, height }) =>
    fc.record({
      image: fc
        .uint8Array({ minLength: width * height * 4, maxLength: width * height * 4 })
        .map((bytes): Pixels => ({ data: new Uint8ClampedArray(bytes), width, height })),
      rect: fc
        .record({ x: fc.integer({ min: 0, max: width - 1 }), y: fc.integer({ min: 0, max: height - 1 }) })
        .chain(({ x, y }) =>
          fc.record({
            x: fc.constant(x),
            y: fc.constant(y),
            width: fc.integer({ min: 0, max: width - x }),
            height: fc.integer({ min: 0, max: height - y }),
          }),
        ),
    }),
  );

const clone = (image: Pixels): Pixels => ({ ...image, data: new Uint8ClampedArray(image.data) });

function outsideUnchanged(before: Pixels, after: Pixels, rect: Rect) {
  for (let y = 0; y < before.height; y++) {
    for (let x = 0; x < before.width; x++) {
      const inside = x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
      if (inside) continue;
      const i = (y * before.width + x) * 4;
      for (let c = 0; c < 4; c++) if (after.data[i + c] !== before.data[i + c]) return false;
    }
  }
  return true;
}

describe('boxBlur', () => {
  test('matches the reference implementation byte for byte', () => {
    fc.assert(
      fc.property(imageAndRect, fc.double({ min: 0, max: 40, noNaN: true }), ({ image, rect }, radius) => {
        const fast = clone(image);
        const slow = clone(image);
        boxBlur(fast, rect, radius);
        referenceBoxBlur(slow, rect, radius);
        expect(Array.from(fast.data)).toEqual(Array.from(slow.data));
      }),
      { numRuns: 400 },
    );
  });

  test('matches the reference on a larger image with a large radius', () => {
    const width = 90;
    const height = 70;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i++) data[i] = (i * 2654435761) >>> 24;
    for (const radius of [1, 7, 33, 200]) {
      const rect = { x: 5, y: 3, width: 80, height: 61 };
      const fast = { data: new Uint8ClampedArray(data), width, height };
      const slow = { data: new Uint8ClampedArray(data), width, height };
      boxBlur(fast, rect, radius);
      referenceBoxBlur(slow, rect, radius);
      expect(fast.data).toEqual(slow.data);
    }
  });

  test('never changes a pixel outside the rectangle', () => {
    fc.assert(
      fc.property(imageAndRect, fc.integer({ min: 0, max: 30 }), ({ image, rect }, radius) => {
        const before = clone(image);
        boxBlur(image, rect, radius);
        return outsideUnchanged(before, image, rect);
      }),
    );
  });

  test('leaves a single-colour region exactly as it was', () => {
    fc.assert(
      fc.property(
        imageAndRect,
        fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255), fc.nat(255)),
        fc.integer({ min: 1, max: 30 }),
        ({ image, rect }, rgba, radius) => {
          fillRect(image, rect, rgba);
          const before = clone(image);
          boxBlur(image, rect, radius);
          expect(image.data).toEqual(before.data);
        },
      ),
    );
  });

  test('keeps every channel within the range it had inside the rectangle', () => {
    fc.assert(
      fc.property(imageAndRect, fc.integer({ min: 1, max: 30 }), ({ image, rect }, radius) => {
        const range = (img: Pixels, c: number) => {
          let lo = 255;
          let hi = 0;
          for (let y = rect.y; y < rect.y + rect.height; y++) {
            for (let x = rect.x; x < rect.x + rect.width; x++) {
              const v = img.data[(y * img.width + x) * 4 + c];
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
          }
          return [lo, hi];
        };
        const before = clone(image);
        boxBlur(image, rect, radius);
        for (let c = 0; c < 4; c++) {
          const [lo, hi] = range(before, c);
          const [newLo, newHi] = range(image, c);
          if (rect.width && rect.height && (newLo < lo || newHi > hi)) return false;
        }
        return true;
      }),
    );
  });
});

describe('pixelate', () => {
  test('never changes a pixel outside the rectangle, and makes each block one colour', () => {
    fc.assert(
      fc.property(imageAndRect, fc.double({ min: 0, max: 12, noNaN: true }), ({ image, rect }, block) => {
        const before = clone(image);
        pixelate(image, rect, block);
        if (!outsideUnchanged(before, image, rect)) return false;
        const size = Math.max(1, Math.round(block));
        for (let y = rect.y; y < rect.y + rect.height; y++) {
          for (let x = rect.x; x < rect.x + rect.width; x++) {
            const bx = rect.x + Math.floor((x - rect.x) / size) * size;
            const by = rect.y + Math.floor((y - rect.y) / size) * size;
            const i = (y * image.width + x) * 4;
            const j = (by * image.width + bx) * 4;
            for (let c = 0; c < 4; c++) if (image.data[i + c] !== image.data[j + c]) return false;
          }
        }
        return true;
      }),
    );
  });
});

describe('fillRect', () => {
  test('paints exactly the rectangle', () => {
    fc.assert(
      fc.property(
        imageAndRect,
        fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255), fc.nat(255)),
        ({ image, rect }, rgba) => {
          const before = clone(image);
          fillRect(image, rect, rgba);
          if (!outsideUnchanged(before, image, rect)) return false;
          for (let y = rect.y; y < rect.y + rect.height; y++) {
            for (let x = rect.x; x < rect.x + rect.width; x++) {
              const i = (y * image.width + x) * 4;
              for (let c = 0; c < 4; c++) if (image.data[i + c] !== rgba[c]) return false;
            }
          }
          return true;
        },
      ),
    );
  });
});
