/**
 * Property tests for moving and resizing marks on a page. The first block
 * pins a counterexample: forcing MIN_MARK_SIZE when the page had less room
 * pushed the box past the edge.
 */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import type { Box } from './overlay';
import {
  MIN_MARK_SIZE,
  centeredBox,
  moveBox,
  resizeBox,
  toPagePoint,
  type Corner,
  type PageSize,
} from './overlay-geometry';

const corners: Corner[] = ['nw', 'ne', 'sw', 'se'];

const onPage = (box: Box, page: PageSize, eps = 1e-9) =>
  box.x >= -eps &&
  box.y >= -eps &&
  box.w >= -eps &&
  box.h >= -eps &&
  box.x + box.w <= page.width + eps &&
  box.y + box.h <= page.height + eps;

const pageArb = fc.record({
  width: fc.integer({ min: 20, max: 400 }),
  height: fc.integer({ min: 20, max: 400 }),
});

/** Boxes that already fit on the page — the same ones the UI can produce. */
const boxOnPage = pageArb.chain((page) =>
  fc
    .record({
      w: fc.integer({ min: 1, max: page.width }),
      h: fc.integer({ min: 1, max: page.height }),
    })
    .chain(({ w, h }) =>
      fc.record({
        page: fc.constant(page),
        box: fc.record({
          x: fc.integer({ min: 0, max: page.width - w }),
          y: fc.integer({ min: 0, max: page.height - h }),
          w: fc.constant(w),
          h: fc.constant(h),
        }),
      }),
    ),
);

describe('resizeBox (min size used to overflow the page)', () => {
  test('any drag of an on-page box stays on the page', () => {
    fc.assert(
      fc.property(
        boxOnPage,
        fc.constantFrom(...corners),
        fc.double({ min: -500, max: 500, noNaN: true }),
        fc.double({ min: -500, max: 500, noNaN: true }),
        fc.boolean(),
        ({ page, box }, corner, dx, dy, keepAspect) =>
          onPage(resizeBox(box, corner, dx, dy, page, { keepAspect }), page),
      ),
      {
        examples: [
          [{ page: { width: 100, height: 100 }, box: { x: 97, y: 50, w: 2, h: 2 } }, 'se', -1, -1, false],
        ],
      },
    );
  });

  test('keepAspect preserves the starting ratio when the result is non-degenerate', () => {
    fc.assert(
      fc.property(
        boxOnPage.filter(({ box }) => box.w >= 1 && box.h >= 1),
        fc.constantFrom(...corners),
        fc.double({ min: -200, max: 200, noNaN: true }),
        fc.double({ min: -200, max: 200, noNaN: true }),
        ({ page, box }, corner, dx, dy) => {
          const result = resizeBox(box, corner, dx, dy, page, { keepAspect: true });
          if (result.w < 1e-6 || result.h < 1e-6) return true;
          return Math.abs(result.w / result.h - box.w / box.h) < 1e-6;
        },
      ),
    );
  });

  test('the opposite corner stays put unless the drag flips past it', () => {
    const box = { x: 100, y: 100, w: 60, h: 40 };
    const page = { width: 300, height: 400 };
    const se = resizeBox(box, 'se', 20, 10, page);
    expect(se).toEqual({ x: 100, y: 100, w: 80, h: 50 });
    const nw = resizeBox(box, 'nw', -20, -10, page);
    expect(nw).toEqual({ x: 80, y: 90, w: 80, h: 50 });
  });
});

describe('moveBox', () => {
  test('keeps size and stays on the page', () => {
    fc.assert(
      fc.property(
        boxOnPage,
        fc.double({ min: -800, max: 800, noNaN: true }),
        fc.double({ min: -800, max: 800, noNaN: true }),
        ({ page, box }, dx, dy) => {
          const result = moveBox(box, dx, dy, page);
          return result.w === box.w && result.h === box.h && onPage(result, page);
        },
      ),
    );
  });
});

describe('centeredBox', () => {
  test('a box no larger than the page sits on the page and covers the point when there is room', () => {
    fc.assert(
      fc.property(
        pageArb.chain((page) =>
          fc.record({
            page: fc.constant(page),
            width: fc.integer({ min: 1, max: page.width }),
            height: fc.integer({ min: 1, max: page.height }),
            x: fc.double({ min: 0, max: page.width, noNaN: true }),
            y: fc.double({ min: 0, max: page.height, noNaN: true }),
          }),
        ),
        ({ page, width, height, x, y }) => {
          const box = centeredBox({ x, y }, width, height, page);
          if (!onPage(box, page)) return false;
          if (box.w !== width || box.h !== height) return false;
          const roomX = x >= width / 2 && x <= page.width - width / 2;
          const roomY = y >= height / 2 && y <= page.height - height / 2;
          if (roomX && Math.abs(box.x + box.w / 2 - x) > 1e-9) return false;
          if (roomY && Math.abs(box.y + box.h / 2 - y) > 1e-9) return false;
          return true;
        },
      ),
    );
  });
});

describe('toPagePoint', () => {
  test('a pointer on a positive-size display rect maps onto the page', () => {
    fc.assert(
      fc.property(
        pageArb,
        fc.record({
          left: fc.double({ min: -200, max: 200, noNaN: true }),
          top: fc.double({ min: -200, max: 200, noNaN: true }),
          width: fc.double({ min: 1, max: 800, noNaN: true }),
          height: fc.double({ min: 1, max: 800, noNaN: true }),
        }),
        fc.double({ min: -400, max: 1200, noNaN: true }),
        fc.double({ min: -400, max: 1200, noNaN: true }),
        (page, rect, x, y) => {
          const point = toPagePoint({ x, y }, rect, page);
          return (
            point.x >= 0 &&
            point.y >= 0 &&
            point.x <= page.width &&
            point.y <= page.height &&
            Number.isFinite(point.x) &&
            Number.isFinite(point.y)
          );
        },
      ),
    );
  });
});

describe('MIN_MARK_SIZE', () => {
  test('is the size the UI uses as a floor when the page has room', () => {
    expect(MIN_MARK_SIZE).toBe(6);
  });
});
