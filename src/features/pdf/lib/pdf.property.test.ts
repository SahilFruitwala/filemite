/**
 * Property tests for PDF helpers that used to sit outside the invariant
 * suite: page ranges, page order, compression, signatures and Images-to-PDF
 * layout. Blocks that guard a past bug fix name its commit.
 */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { createCompressOps } from './compress';
import { COMPRESS_PRESETS } from './compress-presets';
import { layoutImagePage, type ImagePageOptions } from './image-pages';
import { hexToRgb, encodeLatin } from './overlay';
import {
  chunkPages,
  cutsToGroups,
  formatRanges,
  groupsToCuts,
  parseRanges,
} from './page-ranges';
import { initialSlots, moveSlot, reverseSlots, rotateAll, turn, type Rotation } from './page-order';
import { contentBounds, inkFromPaper } from './signature';
import { makePdf } from './test-pdf';
import { inspectPdf } from './test-viewer';

describe('parseRanges / formatRanges', () => {
  const pageSet = fc.integer({ min: 1, max: 40 }).chain((n) =>
    fc.record({
      n: fc.constant(n),
      pages: fc.uniqueArray(fc.integer({ min: 1, max: n }), { minLength: 1, maxLength: n }),
    }),
  );

  test('every page a successful parse yields is in 1..n', () => {
    fc.assert(
      fc.property(pageSet, ({ n, pages }) => {
        const result = parseRanges(formatRanges(pages), n);
        if (!result.ok) return false;
        return result.groups.flat().every((page) => page >= 1 && page <= n);
      }),
    );
  });

  test('formatRanges then parseRanges recovers the unique sorted pages', () => {
    fc.assert(
      fc.property(pageSet, ({ n, pages }) => {
        const result = parseRanges(formatRanges(pages), n);
        if (!result.ok) return false;
        const got = result.groups.flat();
        const expected = [...new Set(pages)].sort((a, b) => a - b);
        return got.length === expected.length && got.every((page, i) => page === expected[i]);
      }),
    );
  });

  test('open, reversed and keyword ranges stay inside the document', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 30 }), (n) => {
        const inputs = [`1-${n}`, `${n}-1`, 'z', 'end', 'last', `${n}-`, `-1`, `1, ${n}`];
        return inputs.every((input) => {
          const result = parseRanges(input, n);
          return result.ok && result.groups.flat().every((page) => page >= 1 && page <= n);
        });
      }),
    );
  });
});

describe('cutsToGroups / groupsToCuts', () => {
  test('are inverses on any in-order partition of 1..n', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 25 }).chain((n) =>
          fc.record({
            n: fc.constant(n),
            cuts: fc.uniqueArray(fc.integer({ min: 1, max: Math.max(1, n - 1) }), {
              maxLength: n - 1,
            }).map((cuts) => (n === 1 ? [] : cuts.filter((c) => c < n))),
          }),
        ),
        ({ n, cuts }) => {
          const set = new Set(cuts);
          const groups = cutsToGroups(set, n);
          const back = groupsToCuts(groups, n);
          if (!back) return false;
          if (back.size !== set.size) return false;
          for (const cut of set) if (!back.has(cut)) return false;
          const again = cutsToGroups(back, n);
          return JSON.stringify(again) === JSON.stringify(groups);
        },
      ),
    );
  });
});

describe('chunkPages', () => {
  test('partitions 1..n into runs of `size` (last run shorter)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 40 }), fc.integer({ min: -3, max: 20 }), (n, size) => {
        const groups = chunkPages(n, size);
        const flat = groups.flat();
        if (flat.length !== n) return false;
        if (flat.some((page, i) => page !== i + 1)) return false;
        const chunk = Math.max(1, Math.floor(size));
        return groups.every((group, i) =>
          i === groups.length - 1 ? group.length >= 1 && group.length <= chunk : group.length === chunk,
        );
      }),
    );
  });
});

describe('page-order', () => {
  test('turn is addition mod 360 on {0,90,180,270}', () => {
    const angles: Rotation[] = [0, 90, 180, 270];
    const steps = [90, -90, 180] as const;
    for (const from of angles) {
      for (const by of steps) {
        expect(turn(from, by)).toBe(((((from + by) % 360) + 360) % 360) as Rotation);
      }
    }
    expect(turn(turn(turn(turn(0, 90), 90), 90), 90)).toBe(0);
    expect(turn(turn(90, 90), -90)).toBe(90);
    expect(turn(turn(0, 180), 180)).toBe(0);
  });

  test('reverse twice is identity; four 90° rotates is identity', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
        const slots = initialSlots(n);
        const reversed = reverseSlots(reverseSlots(slots));
        if (JSON.stringify(reversed) !== JSON.stringify(slots)) return false;
        return JSON.stringify(rotateAll(rotateAll(rotateAll(rotateAll(slots, 90), 90), 90), 90)) === JSON.stringify(slots);
      }),
    );
  });

  test('moveSlot is a permutation of the original pages', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 15 }).chain((n) =>
          fc.record({
            n: fc.constant(n),
            page: fc.integer({ min: 1, max: n }),
            over: fc.integer({ min: 1, max: n }),
          }),
        ),
        ({ n, page, over }) => {
          const slots = initialSlots(n);
          const next = moveSlot(slots, page, over);
          const pages = next.map((slot) => slot.page).sort((a, b) => a - b);
          return pages.length === n && pages.every((p, i) => p === i + 1);
        },
      ),
    );
  });
});

describe('compress (quire)', () => {
  test('any preset keeps the page count, page sizes and text of a text document', async () => {
    const { compress } = createCompressOps();
    const levels = Object.keys(COMPRESS_PRESETS) as (keyof typeof COMPRESS_PRESETS)[];
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 4 }),
        fc.constantFrom(...levels),
        fc.boolean(),
        async (pages, level, grayscale) => {
          const source = makePdf(pages);
          const { bytes } = await compress({ bytes: source }, { ...COMPRESS_PRESETS[level], grayscale });
          const before = inspectPdf(source);
          const after = inspectPdf(bytes);
          expect(after.widths).toEqual(before.widths);
          expect(after.texts).toEqual(before.texts);
        },
      ),
      { numRuns: 12 },
    );
  });
});

describe('contentBounds', () => {
  test('the returned box is tight around pixels above the threshold', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 12 }).chain((w) =>
          fc.integer({ min: 1, max: 12 }).chain((h) =>
            fc.record({
              width: fc.constant(w),
              height: fc.constant(h),
              data: fc.uint8Array({ minLength: w * h * 4, maxLength: w * h * 4 }),
              threshold: fc.integer({ min: 0, max: 40 }),
            }),
          ),
        ),
        ({ width, height, data, threshold: cut }) => {
          const rgba = new Uint8ClampedArray(data);
          const box = contentBounds(rgba, width, height, cut);
          const opaque = (x: number, y: number) => rgba[(y * width + x) * 4 + 3] > cut;
          const hits: [number, number][] = [];
          for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) if (opaque(x, y)) hits.push([x, y]);
          }
          if (!hits.length) return box === null;
          if (!box) return false;
          const xs = hits.map(([x]) => x);
          const ys = hits.map(([, y]) => y);
          return (
            box.x === Math.min(...xs) &&
            box.y === Math.min(...ys) &&
            box.width === Math.max(...xs) - box.x + 1 &&
            box.height === Math.max(...ys) - box.y + 1
          );
        },
      ),
    );
  });
});

describe('inkFromPaper', () => {
  test('every pixel becomes the ink colour with alpha in 0–255', () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 4, maxLength: 64 }).filter((bytes) => bytes.length % 4 === 0),
        fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255)),
        (bytes, ink) => {
          const rgba = new Uint8ClampedArray(bytes);
          inkFromPaper(rgba, ink);
          for (let i = 0; i < rgba.length; i += 4) {
            if (rgba[i] !== ink[0] || rgba[i + 1] !== ink[1] || rgba[i + 2] !== ink[2]) return false;
          }
          return true;
        },
      ),
    );
  });
});

describe('layoutImagePage', () => {
  const options: fc.Arbitrary<ImagePageOptions> = fc.record({
    pageSize: fc.constantFrom('fit', 'a4', 'letter'),
    orientation: fc.constantFrom('auto', 'portrait', 'landscape'),
    margin: fc.constantFrom('none', 'small', 'large'),
  });

  test('the image rectangle sits on a positive-size page', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4000 }),
        fc.integer({ min: 1, max: 4000 }),
        options,
        (imageWidth, imageHeight, choice) => {
          const layout = layoutImagePage(imageWidth, imageHeight, choice);
          if (layout.pageWidth <= 0 || layout.pageHeight <= 0) return false;
          if (layout.width <= 0 || layout.height <= 0) return false;
          return (
            layout.x >= -1e-9 &&
            layout.y >= -1e-9 &&
            layout.x + layout.width <= layout.pageWidth + 1e-6 &&
            layout.y + layout.height <= layout.pageHeight + 1e-6
          );
        },
      ),
    );
  });
});

describe('hexToRgb / encodeLatin', () => {
  test('hex colours decode to 0–1 components; anything else is black', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^#[0-9a-fA-F]{6}$/), (hex) => {
        const rgb = hexToRgb(hex);
        return rgb.every((c) => c >= 0 && c <= 1);
      }),
    );
    expect(hexToRgb('not-a-colour')).toEqual([0, 0, 0]);
  });

  test('encodeLatin marks lost exactly when a character becomes “?”', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (text) => {
        const { bytes, lost } = encodeLatin(text);
        const chars = [...text];
        if (bytes.length !== chars.length) return false;
        const replaced = chars.some((char, i) => {
          const code = char.codePointAt(0)!;
          const mapped = bytes[i];
          const isQuestion = mapped === 0x3f && code !== 0x3f;
          return isQuestion;
        });
        return lost === replaced;
      }),
    );
  });
});
