/**
 * Property tests for the carousel geometry. Each block names the bug fix it
 * guards, so a regression points straight at the history.
 */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import {
  MAX_SLIDES,
  MIN_SLIDES,
  SLIDE_SHAPES,
  SLIDE_WIDTH,
  arrangeAcrossSeams,
  cornerRadius,
  coverCrop,
  panFocus,
  panoramaSource,
  seams,
  sideBySideCells,
  slideFileName,
  snapRect,
  SNAP_DISTANCE,
  suggestedSlides,
} from './carousel';

const slides = fc.integer({ min: MIN_SLIDES, max: MAX_SLIDES });
const stripHeight = fc.constantFrom(...SLIDE_SHAPES.map((shape) => shape.height));
const aspect = fc.double({ min: 0.25, max: 5, noNaN: true });
const photos = (max: number) =>
  fc.array(aspect, { minLength: 1, maxLength: max }).map((aspects) =>
    aspects.map((value, i) => ({ id: String(i), aspect: value })),
  );
/** Spacing slider: 0–4 % of a slide, in half-percent steps. */
const spacingGap = fc.integer({ min: 0, max: 8 }).map((half) => Math.round((half / 2 / 100) * SLIDE_WIDTH));

const crosses = (p: { x: number; width: number }, cut: number) => p.x < cut && cut < p.x + p.width;

describe('arrangeAcrossSeams (Free layout)', () => {
  test('db2826d: with no more photos than cuts, every photo sits across its own cut', () => {
    fc.assert(
      fc.property(slides, stripHeight, photos(MAX_SLIDES - 1), (count, height, list) => {
        fc.pre(list.length <= count - 1);
        const placed = arrangeAcrossSeams(list, count, height);
        const cuts = seams(count);
        const used = placed.map((p) => cuts.findIndex((cut) => crosses(p, cut)));
        return used.every((index) => index !== -1) && new Set(used).size === placed.length;
      }),
    );
  });

  test('db2826d: with at least as many photos as cuts, every cut has a photo across it', () => {
    fc.assert(
      fc.property(slides, stripHeight, photos(2 * MAX_SLIDES - 1), (count, height, list) => {
        fc.pre(list.length >= count - 1 && list.length <= 2 * count - 1);
        const placed = arrangeAcrossSeams(list, count, height);
        return seams(count).every((cut) => placed.some((p) => crosses(p, cut)));
      }),
      {
        // Found by this property: a very wide middle photo squeezed both narrow neighbours off their cuts.
        examples: [[3, 1350, [{ id: '0', aspect: 0.25 }, { id: '1', aspect: 4.92 }, { id: '2', aspect: 0.25 }]]],
        numRuns: 1000,
      },
    );
  });

  test('fe43747: a photo is only made smaller than it wants when it is pressed against a neighbour or the edge', () => {
    fc.assert(
      fc.property(slides, stripHeight, photos(2 * MAX_SLIDES), (count, height, list) => {
        const placed = arrangeAcrossSeams(list, count, height);
        // Before the fix a photo was held to twice the distance to its nearest neighbour,
        // leaving empty space on both sides. Now a shrunk photo has no slack on at least one side:
        // at most both paddings (30 each) plus rounding to a neighbour, or one padding to the edge.
        return placed.every((p, i) => {
          const wanted = height * (list.length > 1 && i % 2 ? 0.56 : 0.66) * list[i].aspect;
          if (p.width >= Math.min(wanted, count * SLIDE_WIDTH * 0.9) - 1) return true;
          const leftGap = i === 0 ? p.x - 30 : p.x - (placed[i - 1].x + placed[i - 1].width);
          const right = i === placed.length - 1 ? count * SLIDE_WIDTH - 30 : placed[i + 1].x;
          return Math.min(leftGap, right - (p.x + p.width)) <= 2 * 30 + 2;
        });
      }),
    );
  });

  test('photos stay on the strip, keep their order and never overlap', () => {
    fc.assert(
      fc.property(slides, stripHeight, photos(2 * MAX_SLIDES), (count, height, list) => {
        const placed = arrangeAcrossSeams(list, count, height);
        return placed.every(
          (p, i) =>
            p.width >= 1 &&
            p.x >= 0 &&
            p.x + p.width <= count * SLIDE_WIDTH &&
            p.y >= 0 &&
            p.y + p.width / list[i].aspect <= height + 1 &&
            (i === 0 || placed[i - 1].x + placed[i - 1].width <= p.x),
        );
      }),
    );
  });
});

describe('sideBySideCells (Side by side)', () => {
  test('cells keep their order, stay on the strip, never overlap and leave the gap between them', () => {
    fc.assert(
      fc.property(fc.array(aspect, { minLength: 1, maxLength: 20 }), slides, stripHeight, spacingGap, (aspects, count, height, gap) => {
        const cells = sideBySideCells(aspects, count, height, gap);
        const total = count * SLIDE_WIDTH;
        return (
          cells.length === aspects.length &&
          cells[0].x === gap &&
          cells[cells.length - 1].x + cells[cells.length - 1].width === total - gap &&
          cells.every(
            (c, i) =>
              c.width >= 1 &&
              c.y === gap &&
              c.height === height - 2 * gap &&
              (i === 0 || c.x === cells[i - 1].x + cells[i - 1].width + gap),
          )
        );
      }),
    );
  });

  test('narrower photos are never cropped more than wider ones', () => {
    fc.assert(
      fc.property(fc.array(aspect, { minLength: 2, maxLength: 12 }), slides, stripHeight, (aspects, count, height) => {
        const cells = sideBySideCells(aspects, count, height);
        // Share of each photo's natural width that survives; must not increase with photo width.
        // Each cell is rounded to whole pixels, so allow one pixel of slack per cell.
        const kept = cells.map((c, i) => Math.min(1, c.width / (aspects[i] * c.height)));
        return aspects.every((a, i) => aspects.every((b, j) => !(a < b) || kept[i] >= kept[j] - 1 / cells[i].width - 1 / cells[j].width));
      }),
    );
  });
});

describe('cornerRadius', () => {
  test('a19969c: Side by side photos are square at 0 spacing, whatever radius was set before', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), fc.integer({ min: 1, max: 4000 }), fc.integer({ min: 1, max: 2000 }), (radius, width, height) => {
        return cornerRadius(radius, { width, height }, 0) === 0;
      }),
    );
  });

  test('is never negative or more than half the shorter side', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), fc.integer({ min: 1, max: 4000 }), fc.integer({ min: 1, max: 2000 }), fc.option(spacingGap, { nil: undefined }), (radius, width, height, gap) => {
        const r = cornerRadius(radius, { width, height }, gap);
        return r >= 0 && r <= Math.min(width, height) / 2;
      }),
    );
  });
});

describe('crops', () => {
  test('coverCrop stays inside the photo and has the cell’s shape', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 6000 }),
        fc.integer({ min: 1, max: 6000 }),
        fc.integer({ min: 1, max: 3000 }),
        fc.integer({ min: 1, max: 3000 }),
        fc.double({ min: -1, max: 2, noNaN: true }),
        fc.double({ min: -1, max: 2, noNaN: true }),
        (iw, ih, cw, ch, fx, fy) => {
          const c = coverCrop(iw, ih, { x: 0, y: 0, width: cw, height: ch }, { x: fx, y: fy });
          const eps = 1e-6 * Math.max(iw, ih);
          return (
            c.sx >= -eps &&
            c.sy >= -eps &&
            c.sx + c.sWidth <= iw + eps &&
            c.sy + c.sHeight <= ih + eps &&
            Math.abs(c.sWidth / c.sHeight - cw / ch) <= 1e-9 * (cw / ch)
          );
        },
      ),
    );
  });

  test('panoramaSource is coverCrop over the strip with one focus for both axes', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20000 }),
        fc.integer({ min: 1, max: 5000 }),
        slides,
        stripHeight,
        fc.double({ min: 0, max: 1, noNaN: true }),
        (iw, ih, count, height, focus) => {
          const strip = count * SLIDE_WIDTH;
          // The formula panoramaSource had before it was folded into coverCrop.
          const scale = Math.max(strip / iw, height / ih);
          const expected = {
            sx: (iw - strip / scale) * focus,
            sy: (ih - height / scale) * focus,
            sWidth: strip / scale,
            sHeight: height / scale,
          };
          expect(panoramaSource(iw, ih, strip, height, focus)).toEqual(expected);
        },
      ),
    );
  });

  test('panFocus always lands in 0–1 on both axes', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5000 }),
        fc.integer({ min: 1, max: 5000 }),
        fc.integer({ min: 1, max: 3000 }),
        fc.integer({ min: 1, max: 3000 }),
        fc.record({ x: fc.double({ min: 0, max: 1, noNaN: true }), y: fc.double({ min: 0, max: 1, noNaN: true }) }),
        fc.double({ min: -1e5, max: 1e5, noNaN: true }),
        fc.double({ min: -1e5, max: 1e5, noNaN: true }),
        (iw, ih, cw, ch, focus, dx, dy) => {
          const f = panFocus(focus, iw, ih, { x: 0, y: 0, width: cw, height: ch }, dx, dy);
          return f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 1;
        },
      ),
    );
  });
});

describe('small helpers', () => {
  test('snapRect moves a photo by less than the snap distance and keeps its size', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -500, max: 12000, noNaN: true }),
        fc.double({ min: -500, max: 2000, noNaN: true }),
        fc.integer({ min: 10, max: 3000 }),
        fc.integer({ min: 10, max: 3000 }),
        slides,
        stripHeight,
        (x, y, width, height, count, strip) => {
          const r = snapRect({ x, y, width, height }, count, strip);
          return Math.abs(r.x - x) < SNAP_DISTANCE && Math.abs(r.y - y) < SNAP_DISTANCE && r.width === width && r.height === height;
        },
      ),
    );
  });

  test('slide files sort in posting order', () => {
    fc.assert(
      fc.property(slides, (count) => {
        const names = Array.from({ length: count }, (_, i) => slideFileName(i, count));
        return names.every((name, i) => i === 0 || names[i - 1] < name);
      }),
    );
  });

  test('suggested slides are always within the limits', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1000, noNaN: true }), fc.constantFrom(...SLIDE_SHAPES.map((s) => s.id)), (ratio, shape) => {
        const n = suggestedSlides(ratio, shape);
        return n >= MIN_SLIDES && n <= MAX_SLIDES;
      }),
    );
  });
});
