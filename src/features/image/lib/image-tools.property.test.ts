/**
 * Property tests for the image tools' pure logic. Blocks that guard a past bug
 * fix name its commit; the rest pin invariants the tools rely on.
 */
import fc from 'fast-check';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { MAX_BROWSER_IMAGE_BYTES, MAX_IMAGE_BYTES } from '@/lib/limits';
import { PREVIEW_MAX_SIDE, fitWithin } from './canvas';
import { COLLAGE_ASPECTS, collageCells, coverSource, type CollageLayout } from './collage';
import { suggestForResults, LOW_SAVINGS, type CompressResult } from './compress-suggestion';
import {
  MAX_TILES,
  WATERMARK_POSITIONS,
  clampRect,
  nudgeRect,
  placeWatermark,
  tilePositions,
  type ArrowKey,
} from './edit-geometry';
import { imageProblem } from './files';
import { frameLayout } from './frame';
import { gifSize, pingPong } from './gif';
import { upscaleSize } from './upscale';
import {
  IDENTITY,
  canvasTransform,
  flipHorizontal,
  flipVertical,
  isIdentity,
  orientedSize,
  rotateLeft,
  rotateRight,
  type Orientation,
} from './orientation';
import { PHOTO_SIZES, SHEETS, MAX_MM, MIN_MM, mmToPx, sheetLayout } from './passport';
import { STRENGTH_MAX, STRENGTH_MIN, redactionAmount } from './redaction';
import { planResize, type ResizeFit } from './resize-plan';

const side = (max = 6000) => fc.integer({ min: 1, max });

describe('nudgeRect (512ce52: keyboard-moved boxes stay inside the image)', () => {
  const imageAndBox = fc
    .record({ width: side(800), height: side(800) })
    .chain((image) =>
      fc
        .record({ x: fc.nat(image.width - 1), y: fc.nat(image.height - 1) })
        .chain(({ x, y }) =>
          fc.record({
            image: fc.constant(image),
            rect: fc.record({
              x: fc.constant(x),
              y: fc.constant(y),
              width: fc.integer({ min: 1, max: image.width - x }),
              height: fc.integer({ min: 1, max: image.height - y }),
            }),
          }),
        ),
    );
  const key = fc.constantFrom<ArrowKey>('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown');

  test('any sequence of moves and resizes keeps the box inside and at least 1 px each way', () => {
    fc.assert(
      fc.property(
        imageAndBox,
        fc.array(fc.tuple(key, fc.integer({ min: 1, max: 100 }), fc.boolean()), { maxLength: 40 }),
        ({ image, rect }, moves) => {
          let box = rect;
          for (const [k, step, resize] of moves) {
            box = nudgeRect(box, k, step, resize, image);
            if (box.x < 0 || box.y < 0 || box.width < 1 || box.height < 1) return false;
            if (box.x + box.width > image.width || box.y + box.height > image.height) return false;
          }
          return true;
        },
      ),
    );
  });

  test('moving never changes the size; resizing never moves the top-left corner', () => {
    fc.assert(
      fc.property(imageAndBox, key, fc.integer({ min: 1, max: 100 }), ({ image, rect }, k, step) => {
        const moved = nudgeRect(rect, k, step, false, image);
        const resized = nudgeRect(rect, k, step, true, image);
        return (
          moved.width === rect.width &&
          moved.height === rect.height &&
          resized.x === rect.x &&
          resized.y === rect.y
        );
      }),
    );
  });

  test('clampRect returns whole pixels inside the image covering all of the visible part', () => {
    fc.assert(
      fc.property(
        side(500),
        side(500),
        fc.double({ min: -600, max: 600, noNaN: true }),
        fc.double({ min: -600, max: 600, noNaN: true }),
        fc.double({ min: 0, max: 800, noNaN: true }),
        fc.double({ min: 0, max: 800, noNaN: true }),
        (W, H, x, y, width, height) => {
          const r = clampRect({ x, y, width, height }, W, H);
          const visible = Math.min(W, x + width) > Math.max(0, x) && Math.min(H, y + height) > Math.max(0, y);
          if (!r) return !visible;
          return (
            Number.isInteger(r.x + r.y + r.width + r.height) &&
            r.x >= 0 && r.y >= 0 && r.width >= 1 && r.height >= 1 &&
            r.x + r.width <= W && r.y + r.height <= H &&
            r.x <= Math.max(0, x) && r.y <= Math.max(0, y) &&
            r.x + r.width >= Math.min(W, x + width) && r.y + r.height >= Math.min(H, y + height)
          );
        },
      ),
    );
  });
});

describe('orientation (6e8b643: turns and flips compose exactly) — exhaustive proof', () => {
  const steps = [rotateRight, rotateLeft, flipHorizontal, flipVertical];
  const key = (o: Orientation) => `${o.a},${o.b},${o.c},${o.d}`;

  /** Every orientation reachable from the identity by any sequence of steps (breadth-first closure). */
  function reachable(): Orientation[] {
    const seen = new Map([[key(IDENTITY), IDENTITY]]);
    const queue = [IDENTITY];
    while (queue.length) {
      const current = queue.shift()!;
      for (const step of steps) {
        const next = step(current);
        if (!seen.has(key(next))) {
          seen.set(key(next), next);
          queue.push(next);
        }
      }
    }
    return [...seen.values()];
  }
  const all = reachable();

  test('exactly the 8 symmetries of a rectangle are reachable, all signed permutation matrices', () => {
    expect(all).toHaveLength(8);
    for (const o of all) {
      const entries = [o.a, o.b, o.c, o.d];
      expect(entries.every((v) => v === 0 || v === 1 || v === -1)).toBe(true);
      expect(Math.abs(o.a * o.d - o.b * o.c)).toBe(1);
      expect(Object.is(o.a, -0) || Object.is(o.b, -0) || Object.is(o.c, -0) || Object.is(o.d, -0)).toBe(false);
    }
  });

  test('each step permutes the 8 orientations, and has the inverse the UI implies', () => {
    for (const step of steps) expect(new Set(all.map((o) => key(step(o)))).size).toBe(8);
    for (const o of all) {
      expect(rotateLeft(rotateRight(o))).toEqual(o);
      expect(flipHorizontal(flipHorizontal(o))).toEqual(o);
      expect(flipVertical(flipVertical(o))).toEqual(o);
      expect(rotateRight(rotateRight(rotateRight(rotateRight(o))))).toEqual(o);
      expect(flipVertical(flipHorizontal(o))).toEqual(rotateRight(rotateRight(o)));
    }
    expect(all.filter(isIdentity)).toHaveLength(1);
  });

  test('canvasTransform maps the image exactly onto the output canvas, for every size', () => {
    // For a fixed orientation each mapped corner coordinate is a linear function of (width, height)
    // with no constant term. Two such functions that agree on two linearly independent sizes agree
    // everywhere, so checking (1, 0)-like and (0, 1)-like sizes — here (3, 7) and (11, 5) — proves it.
    for (const o of all) {
      for (const [w, h] of [[3, 7], [11, 5]]) {
        const [a, b, c, d, e, f] = canvasTransform(w, h, o);
        const out = orientedSize(w, h, o);
        const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => [
          a * x + c * y + e,
          b * x + d * y + f,
        ]);
        const xs = corners.map(([x]) => x).sort((p, q) => p - q);
        const ys = corners.map(([, y]) => y).sort((p, q) => p - q);
        expect([xs[0], xs[3], ys[0], ys[3]]).toEqual([0, out.width, 0, out.height]);
      }
    }
  });
});

describe('fitWithin (9ef2f01: previews keep their true aspect ratio)', () => {
  test('never upscales, respects the longest side and keeps the shape within a pixel', () => {
    fc.assert(
      fc.property(side(20000), side(20000), fc.constantFrom(PREVIEW_MAX_SIDE, 900), (w, h, max) => {
        const f = fitWithin(w, h, max);
        const exactW = w * f.scale;
        const exactH = h * f.scale;
        return (
          f.scale <= 1 &&
          Math.max(f.width, f.height) <= max &&
          Math.abs(f.width - exactW) <= 0.5 + 1e-9 + (exactW < 1 ? 1 : 0) &&
          Math.abs(f.height - exactH) <= 0.5 + 1e-9 + (exactH < 1 ? 1 : 0)
        );
      }),
    );
  });
});

describe('planResize (0d9f9bf: browser resize gives the same size as Sharp)', () => {
  const fit = fc.constantFrom<ResizeFit>('cover', 'contain', 'inside', 'fill');

  test('output dimensions equal Sharp’s for any size and fit, including one-sided requests', async () => {
    await fc.assert(
      fc.asyncProperty(
        side(240),
        side(240),
        fc.option(side(320), { nil: undefined }),
        fc.option(side(320), { nil: undefined }),
        fit,
        async (sw, sh, width, height, mode) => {
          fc.pre(width !== undefined || height !== undefined);
          const input = await sharp({ create: { width: sw, height: sh, channels: 3, background: '#000' } }).png().toBuffer();
          const { info } = await sharp(input).resize({ width, height, fit: mode }).raw().toBuffer({ resolveWithObject: true });
          const plan = planResize(sw, sh, { width, height, fit: mode });
          expect([plan.width, plan.height]).toEqual([info.width, info.height]);
        },
      ),
      {
        numRuns: 150,
        // 235×240 → height 312 is 305.5 with dest/src, 305.4999… with Sharp's 1/(src/dest).
        examples: [[235, 240, undefined, 312, 'cover']],
      },
    );
  }, 60_000);

  test('draws from inside the source onto inside the canvas', () => {
    fc.assert(
      fc.property(side(9000), side(9000), fc.option(side(8192), { nil: undefined }), fc.option(side(8192), { nil: undefined }), fit, fc.constantFrom(0, 1920), (sw, sh, width, height, mode, maxWidth) => {
        const { width: W, height: H, source: s, target: t } = planResize(sw, sh, { width, height, fit: mode, maxWidth });
        const eps = 1e-9 * Math.max(sw, sh);
        return (
          W >= 1 && H >= 1 &&
          t.x >= 0 && t.y >= 0 && t.x + t.width <= W && t.y + t.height <= H &&
          s.width > 0 && s.height > 0 && s.x >= -eps && s.y >= -eps &&
          s.x + s.width <= sw + eps && s.y + s.height <= sh + eps
        );
      }),
    );
  });
});

describe('suggestForResults (ff86565: offer another format when compression barely helps)', () => {
  const result = fc.record({
    id: fc.uuid(),
    originalSize: fc.integer({ min: 1, max: 1e8 }),
    outputSize: fc.integer({ min: 1, max: 2e8 }),
    outputType: fc.constantFrom('image/jpeg', 'image/png', 'image/webp'),
  });
  const level = fc.constantFrom<'best' | 'mid' | 'low'>('best', 'mid', 'low');
  const barely = (r: CompressResult) => r.outputSize > (1 - LOW_SAVINGS) * r.originalSize;

  test('suggests something exactly for the files that saved under 10%, unless WebP at the lowest quality is all that is left', () => {
    fc.assert(
      fc.property(fc.array(result, { maxLength: 10 }), level, (results, chosen) => {
        const suggestion = suggestForResults(results, chosen);
        const weak = results.filter(barely);
        if (!weak.length) return suggestion === null;
        if (weak.every((r) => r.outputType === 'image/webp') && chosen === 'low') return suggestion === null;
        return suggestion !== null && JSON.stringify(suggestion.ids) === JSON.stringify(weak.map((r) => r.id));
      }),
    );
  });

  test('never suggests the format a file already came out as, when that is all it would offer', () => {
    fc.assert(
      fc.property(fc.array(result, { minLength: 1, maxLength: 10 }), level, (results, chosen) => {
        const suggestion = suggestForResults(results, chosen);
        if (suggestion?.kind !== 'format') return true;
        const weak = results.filter(barely);
        return suggestion.formats.every((format) => weak.some((r) => r.outputType !== `image/${format}`));
      }),
    );
  });
});

describe('imageProblem (1d07f1f: files over the upload limit are compressed in the browser)', () => {
  const file = fc
    .record({
      size: fc.oneof(fc.integer({ min: 0, max: MAX_IMAGE_BYTES * 2 }), fc.integer({ min: 0, max: MAX_BROWSER_IMAGE_BYTES * 2 })),
      type: fc.constantFrom('image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/heic', 'image/gif', 'application/pdf', ''),
      ext: fc.constantFrom('png', 'jpg', 'avif', 'heic', 'gif', 'txt'),
    })
    .map(({ size, type, ext }) => {
      const f = new File([], `photo.${ext}`, { type });
      Object.defineProperty(f, 'size', { value: size });
      return f;
    });

  test('server tools never accept a file over the upload limit unless it can go to the browser', () => {
    fc.assert(
      fc.property(file, fc.boolean(), (f, large) => {
        const problem = imageProblem(f, 'server', { large });
        if (problem !== null) return true;
        if (!large) return f.size <= MAX_IMAGE_BYTES;
        // Large mode: the browser takes over above the upload limit, but can't open HEIC.
        const heic = /hei[cf]/i.test(`${f.type} ${f.name}`);
        return f.size <= MAX_BROWSER_IMAGE_BYTES && !(heic && f.size > MAX_IMAGE_BYTES);
      }),
    );
  });

  test('a file that passes without large mode also passes with it', () => {
    fc.assert(fc.property(file, (f) => imageProblem(f, 'server') !== null || imageProblem(f, 'server', { large: true }) === null));
  });
});

describe('watermark placement (69fadf2)', () => {
  test('a mark that fits is placed fully inside the image, respecting the margin', () => {
    fc.assert(
      fc.property(side(4000), side(4000), fc.nat(), fc.nat(), fc.constantFrom(...WATERMARK_POSITIONS), (W, H, a, b, position) => {
        const margin = Math.min(W, H) * 0.03;
        const mark = { width: 1 + (a % W), height: 1 + (b % H) };
        fc.pre(mark.width + 2 * margin <= W && mark.height + 2 * margin <= H);
        const p = placeWatermark({ width: W, height: H }, mark, position, margin);
        const eps = 1e-9 * Math.max(W, H);
        return p.x >= margin - eps && p.y >= margin - eps && p.x + mark.width <= W - margin + eps && p.y + mark.height <= H - margin + eps;
      }),
    );
  });

  test('tiles start at the corner, stay under the cap and cover every row of the image', () => {
    fc.assert(
      fc.property(side(3000), side(3000), side(400), side(400), fc.nat(400), fc.nat(400), (W, H, mw, mh, gx, gy) => {
        const tiles = tilePositions({ width: W, height: H }, { width: mw, height: mh }, { x: gx, y: gy });
        if (tiles.length > MAX_TILES || tiles[0].x !== 0 || tiles[0].y !== 0) return false;
        if (tiles.length === MAX_TILES) return true;
        // Rows are one step apart and the last one reaches the bottom edge.
        const rows = [...new Set(tiles.map((t) => t.y))];
        return rows.every((y, i) => i === 0 || y - rows[i - 1] === mh + gy) && rows[rows.length - 1] + mh + gy >= H;
      }),
    );
  });
});

describe('collage cells (counterexample found here: wide spacing gave negative sizes)', () => {
  test('every layout gives each photo a non-empty cell inside the canvas, without overlaps', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<CollageLayout>('grid', 'row', 'column', 'feature'),
        fc.integer({ min: 1, max: 12 }),
        fc.constantFrom(...COLLAGE_ASPECTS.map((a) => a.ratio)),
        fc.integer({ min: 0, max: 16 }),
        fc.option(fc.integer({ min: 1, max: 6 }), { nil: undefined }),
        (layout, count, ratio, halfPercent, columns) => {
          // As the tool does: longest side PREVIEW_MAX_SIDE, spacing 0–8 % of it.
          const width = ratio >= 1 ? PREVIEW_MAX_SIDE : Math.round(PREVIEW_MAX_SIDE * ratio);
          const height = ratio >= 1 ? Math.round(PREVIEW_MAX_SIDE / ratio) : PREVIEW_MAX_SIDE;
          const gap = Math.round((halfPercent / 2 / 100) * Math.max(width, height));
          const cells = collageCells(layout, count, width, height, gap, columns);
          if (cells.length !== count) return false;
          for (const c of cells) {
            if (c.width < 1 || c.height < 1 || c.x < 0 || c.y < 0) return false;
            if (c.x + c.width > width || c.y + c.height > height) return false;
          }
          return cells.every((p, i) =>
            cells.every((q, j) => i === j || p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y),
          );
        },
      ),
    );
  });

  test('a gap that fits is used exactly as asked', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: 0, max: 40 }), (count, gap) => {
        const cells = collageCells('row', count, 2000, 1000, gap);
        return cells[0].x === gap && cells[0].y === gap && cells.every((c, i) => i === 0 || c.x - (cells[i - 1].x + cells[i - 1].width) === gap);
      }),
    );
  });

  test('coverSource fill crops the middle of the photo to the cell’s shape; fit shows it whole inside the cell', () => {
    fc.assert(
      fc.property(side(5000), side(5000), side(2000), side(2000), (iw, ih, cw, ch) => {
        const cell = { x: 7, y: 9, width: cw, height: ch };
        const fill = coverSource(iw, ih, cell, 'fill');
        const fit = coverSource(iw, ih, cell, 'fit');
        const eps = 1e-6 * Math.max(iw, ih, cw, ch);
        return (
          Math.abs(fill.sx - (iw - fill.sx - fill.sWidth)) <= eps &&
          Math.abs(fill.sy - (ih - fill.sy - fill.sHeight)) <= eps &&
          fill.sWidth <= iw + eps && fill.sHeight <= ih + eps &&
          fit.dx >= cell.x - eps && fit.dy >= cell.y - eps &&
          fit.dx + fit.dWidth <= cell.x + cw + eps && fit.dy + fit.dHeight <= cell.y + ch + eps
        );
      }),
    );
  });
});

describe('passport sheets', () => {
  test('every photo lies inside the sheet margins and no two overlap', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...SHEETS.filter((sheet) => sheet.widthMm > 0)),
        fc.oneof(fc.constantFrom(...PHOTO_SIZES), fc.record({ widthMm: fc.integer({ min: MIN_MM, max: MAX_MM }), heightMm: fc.integer({ min: MIN_MM, max: MAX_MM }) })),
        (sheet, photo) => {
          const layout = sheetLayout(sheet, photo);
          const margin = mmToPx(3);
          const { photoWidth: w, photoHeight: h, positions } = layout;
          return (
            positions.every((p) => p.x >= margin - 1 && p.y >= margin - 1 && p.x + w <= layout.width - margin + 1 && p.y + h <= layout.height - margin + 1) &&
            positions.every((p, i) => positions.every((q, j) => i === j || Math.abs(p.x - q.x) >= w || Math.abs(p.y - q.y) >= h))
          );
        },
      ),
    );
  });
});

describe('small helpers', () => {
  test('redaction strength never weakens as the slider goes up', () => {
    fc.assert(
      fc.property(fc.constantFrom('pixelate', 'blur' as const), side(20000), side(20000), fc.integer({ min: STRENGTH_MIN, max: STRENGTH_MAX - 1 }), (mode, w, h, level) => {
        const image = { width: w, height: h };
        return redactionAmount(mode, level, image) <= redactionAmount(mode, level + 1, image);
      }),
    );
  });

  test('gifSize never enlarges and respects the longest side', () => {
    fc.assert(
      fc.property(side(20000), side(20000), fc.integer({ min: 1, max: 2000 }), (w, h, max) => {
        const g = gifSize(w, h, max);
        return g.width >= 1 && g.height >= 1 && g.width <= w && g.height <= h && Math.max(g.width, g.height) <= max;
      }),
    );
  });

  test('pingPong plays forwards then backwards without repeating the ends', () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 40 }), (frames) => {
        const loop = pingPong(frames);
        if (frames.length < 3) return JSON.stringify(loop) === JSON.stringify(frames);
        const back = loop.slice(frames.length);
        return loop.length === 2 * frames.length - 2 && JSON.stringify(back) === JSON.stringify(frames.slice(1, -1).reverse());
      }),
    );
  });
});

describe('upscaleSize', () => {
  test('never exceeds the cap, and keeps the aspect ratio within rounding', () => {
    fc.assert(
      fc.property(side(6000), side(6000), fc.constantFrom(2 as const, 4 as const), fc.integer({ min: 64, max: 8192 }), (w, h, factor, maxSide) => {
        const out = upscaleSize(w, h, factor, maxSide);
        if (out.width < 1 || out.height < 1) return false;
        if (out.width > maxSide || out.height > maxSide) return false;
        const expected = Math.min(factor, maxSide / Math.max(w, h));
        return Math.abs(out.scale - expected) < 1e-12;
      }),
    );
  });
});

describe('frameLayout', () => {
  test('the canvas is the photo plus twice the border and padding', () => {
    fc.assert(
      fc.property(side(2000), side(2000), fc.nat(80), fc.nat(80), fc.nat(50), (w, h, border, padding, radius) => {
        const layout = frameLayout(w, h, { radius, border, padding });
        const inset = border + padding;
        return (
          layout.width === w + inset * 2 &&
          layout.height === h + inset * 2 &&
          layout.image.x === inset &&
          layout.image.width === w &&
          layout.radius <= Math.floor(Math.min(w, h) / 2)
        );
      }),
    );
  });
});
