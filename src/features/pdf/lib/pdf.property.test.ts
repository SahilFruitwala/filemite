/**
 * Property tests for PDF helpers that used to sit outside the invariant
 * suite: page ranges, page order, content streams, image analysis, signatures
 * and Images-to-PDF layout. Blocks that guard a past bug fix name its commit.
 */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { optimizeContentStream, roundNumberToken } from './content-stream';
import {
  MAX_GRAPHIC_COLORS,
  bitsForPalette,
  colorHistogram,
  packIndices,
  pngPredict,
  ssim,
  threshold,
  toLuma,
} from './image-analysis';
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

const encoder = new TextEncoder();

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

describe('roundNumberToken', () => {
  const real = fc
    .tuple(
      fc.constantFrom('', '-', '+'),
      fc.integer({ min: 0, max: 1_000_000 }),
      fc.stringMatching(/^[0-9]{1,12}$/),
    )
    .map(([sign, whole, frac]) => `${sign}${whole}.${frac}`);

  test('never lengthens a token, and a shortened real is still the same number to the kept digits', () => {
    fc.assert(
      fc.property(fc.oneof(real, fc.stringMatching(/^[A-Za-z/]{1,8}$/), fc.integer({ min: -9999, max: 9999 }).map(String)), (token) => {
        const out = roundNumberToken(token);
        if (out.length > token.length) return false;
        if (!/^[+-]?(\d+\.\d*|\.\d+)$/.test(token)) return out === token;
        const value = Number(token);
        if (!Number.isFinite(value)) return out === token;
        return Math.abs(Number(out) - value) <= Math.max(1e-3, Math.abs(value) * 1e-4) + 1e-9;
      }),
    );
  });
});

describe('optimizeContentStream', () => {
  test('never throws; a rewritten stream is no longer than the original', () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 0, maxLength: 200 }), (bytes) => {
        const out = optimizeContentStream(bytes);
        return out === null || out.length <= bytes.length;
      }),
    );
  });

  test('drops comments, keeps parenthesised strings, and gives up on inline images', () => {
    const comments = encoder.encode('100 200 m % a comment\n300 400 l');
    const rewritten = optimizeContentStream(comments);
    expect(rewritten).not.toBeNull();
    expect(new TextDecoder().decode(rewritten!)).not.toContain('%');
    expect(optimizeContentStream(encoder.encode('BI /W 1 ID data EI'))).toBeNull();
    const literal = encoder.encode('(hello (nested) world) Tj');
    const kept = optimizeContentStream(literal);
    expect(new TextDecoder().decode(kept!)).toContain('(hello (nested) world)');
  });
});

describe('image-analysis', () => {
  const rgb = fc.integer({ min: 1, max: 24 }).chain((w) =>
    fc.integer({ min: 1, max: 24 }).chain((h) =>
      fc.record({
        width: fc.constant(w),
        height: fc.constant(h),
        pixels: fc.uint8Array({ minLength: w * h * 3, maxLength: w * h * 3 }),
      }),
    ),
  );

  test('histogram counts sum to the pixel count, or bail out past the graphic cap', () => {
    fc.assert(
      fc.property(rgb, fc.constantFrom(1, 3) as fc.Arbitrary<1 | 3>, ({ pixels, width, height }, channels) => {
        const data = channels === 3 ? pixels : toLuma(pixels, 3);
        const hist = colorHistogram(data, channels);
        if (!hist) return data.length / channels > MAX_GRAPHIC_COLORS;
        let total = 0;
        for (const count of hist.counts) total += count;
        return total === width * height && hist.colors.length === hist.counts.length;
      }),
    );
  });

  test('ssim of an image with itself is 1', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 32 }),
        fc.integer({ min: 1, max: 32 }),
        (width, height) => {
          const luma = new Uint8Array(width * height);
          for (let i = 0; i < luma.length; i++) luma[i] = (i * 37) & 255;
          return ssim(luma, luma, width, height) === 1;
        },
      ),
    );
  });

  test('packIndices is inverted by unpacking the same bit depth', () => {
    const bitsArb = fc.constantFrom(1, 2, 4, 8) as fc.Arbitrary<1 | 2 | 4 | 8>;
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 17 }),
        fc.integer({ min: 1, max: 8 }),
        bitsArb,
        (width, height, bits) => {
          const mask = (1 << bits) - 1;
          const indices = Uint8Array.from({ length: width * height }, (_, i) => i & mask);
          const packed = packIndices(indices, width, height, bits);
          const back = unpackIndices(packed, width, height, bits);
          return back.every((value, i) => value === indices[i]);
        },
      ),
    );
  });

  test('bitsForPalette is the smallest 1/2/4/8 that can hold the palette', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 256 }), (size) => {
        const bits = bitsForPalette(size);
        return 2 ** bits >= size && [1, 2, 4, 8].filter((b) => 2 ** b >= size)[0] === bits;
      }),
    );
  });

  test('pngPredict is inverted by the PNG filter reconstruction', () => {
    fc.assert(
      fc.property(rgb, fc.constantFrom(1, 3), ({ pixels, width, height }, channels) => {
        const data = channels === 3 ? pixels : toLuma(pixels, 3);
        const predicted = pngPredict(data, width, height, channels);
        const row = width * channels;
        if (predicted.length !== (row + 1) * height) return false;
        for (let y = 0; y < height; y++) {
          if (predicted[y * (row + 1)] > 4) return false;
        }
        const back = unfilterPng(predicted, width, height, channels);
        return back.every((value, i) => value === data[i]);
      }),
    );
  });

  test('threshold is 1 exactly on luma at or below the cutoff', () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 1, maxLength: 64 }), fc.nat(255), (luma, cutoff) => {
        const out = threshold(luma, cutoff);
        return out.every((bit, i) => bit === (luma[i] <= cutoff ? 1 : 0));
      }),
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

function unpackIndices(packed: Uint8Array, width: number, height: number, bits: 1 | 2 | 4 | 8) {
  if (bits === 8) return packed;
  const perByte = 8 / bits;
  const rowBytes = Math.ceil(width / perByte);
  const out = new Uint8Array(width * height);
  const mask = (1 << bits) - 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const shift = 8 - bits * ((x % perByte) + 1);
      out[y * width + x] = (packed[y * rowBytes + Math.floor(x / perByte)] >> shift) & mask;
    }
  }
  return out;
}

function unfilterPng(predicted: Uint8Array, width: number, height: number, channels: number) {
  const row = width * channels;
  const out = new Uint8Array(row * height);
  let previous = new Uint8Array(row);
  for (let y = 0; y < height; y++) {
    const filter = predicted[y * (row + 1)];
    const line = predicted.subarray(y * (row + 1) + 1, (y + 1) * (row + 1));
    const current = out.subarray(y * row, (y + 1) * row);
    for (let x = 0; x < row; x++) {
      const left = x >= channels ? current[x - channels] : 0;
      const up = previous[x];
      const upLeft = x >= channels ? previous[x - channels] : 0;
      let recon = 0;
      if (filter === 1) recon = left;
      else if (filter === 2) recon = up;
      else if (filter === 3) recon = (left + up) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(up - upLeft);
        const pb = Math.abs(left - upLeft);
        const pc = Math.abs(left + up - 2 * upLeft);
        recon = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      current[x] = (line[x] + recon) & 255;
    }
    previous = Uint8Array.from(current);
  }
  return out;
}
