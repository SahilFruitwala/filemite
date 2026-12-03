import { describe, expect, test } from 'vitest';

import {
  coverCrop,
  panFocus,
  SLIDE_WIDTH,
  arrangeAcrossSeams,
  hitTest,
  panoramaSource,
  placementRect,
  seams,
  sideBySideCells,
  slideFileName,
  snapRect,
  suggestedSlides,
  suggestedSlidesForRow,
} from './carousel';

describe('seams', () => {
  test('puts a cut between every pair of slides', () => {
    expect(seams(3)).toEqual([SLIDE_WIDTH, SLIDE_WIDTH * 2]);
    expect(seams(1)).toEqual([]);
  });
});

describe('suggestedSlides', () => {
  test('matches the panorama width to whole slides', () => {
    // A 3:1 panorama on 4:5 slides is about 3.75 slides wide.
    expect(suggestedSlides(3, '4:5')).toBe(4);
    expect(suggestedSlides(2, '1:1')).toBe(2);
  });

  test('stays within the slide limits', () => {
    expect(suggestedSlides(0.5, '4:5')).toBe(2);
    expect(suggestedSlides(40, '1:1')).toBe(10);
  });
});

describe('arrangeAcrossSeams', () => {
  test('centres each photo on a cut when there is one photo fewer than slides', () => {
    const photos = [
      { id: 'a', aspect: 1 },
      { id: 'b', aspect: 1.5 },
    ];
    const placed = arrangeAcrossSeams(photos, 3, 1350);
    const cuts = seams(3);
    placed.forEach((placement, i) => {
      const center = placement.x + placement.width / 2;
      expect(Math.abs(center - cuts[i])).toBeLessThanOrEqual(1);
    });
  });

  test('puts a single photo on the middle cut', () => {
    const [placed] = arrangeAcrossSeams([{ id: 'a', aspect: 1 }], 3, 1350);
    expect(Math.abs(placed.x + placed.width / 2 - SLIDE_WIDTH)).toBeLessThanOrEqual(1);
  });

  test('spreads fewer photos than cuts over the cuts', () => {
    const photos = [{ id: 'a', aspect: 1 }, { id: 'b', aspect: 1 }];
    const centers = arrangeAcrossSeams(photos, 5, 1350).map((p) => p.x + p.width / 2);
    expect(Math.abs(centers[0] - SLIDE_WIDTH)).toBeLessThanOrEqual(1);
    expect(Math.abs(centers[1] - SLIDE_WIDTH * 4)).toBeLessThanOrEqual(1);
  });

  test('keeps a photo on every cut when there are more photos than cuts', () => {
    const photos = Array.from({ length: 3 }, (_, i) => ({ id: String(i), aspect: 0.8 }));
    const placed = arrangeAcrossSeams(photos, 3, 1350);
    for (const cut of seams(3)) {
      expect(placed.some((p) => p.x < cut && p.x + p.width > cut)).toBe(true);
    }
  });

  test('lets photos use the empty space beside them', () => {
    const photos = [{ id: 'a', aspect: 0.75 }, { id: 'b', aspect: 3 }, { id: 'c', aspect: 1 }];
    const placed = arrangeAcrossSeams(photos, 3, 1350);
    // Wanted widths at 66% / 56% / 66% of the height, capped only by the space around them.
    expect(placed[0].width).toBeGreaterThan(600);
    expect(placed[1].width).toBeGreaterThan(700);
    expect(placed[2].width).toBeGreaterThan(850);
  });

  test('keeps every photo inside the strip vertically and stops them overlapping', () => {
    const photos = Array.from({ length: 5 }, (_, i) => ({ id: String(i), aspect: i % 2 ? 0.75 : 1.6 }));
    const placed = arrangeAcrossSeams(photos, 4, 1350);
    placed.forEach((placement, i) => {
      const rect = placementRect(placement, photos[i].aspect);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.y + rect.height).toBeLessThanOrEqual(1350 + 1);
      if (i > 0) expect(placed[i - 1].x + placed[i - 1].width).toBeLessThanOrEqual(placement.x);
    });
  });
});

describe('snapRect', () => {
  test('snaps a photo centre onto a nearby cut and the strip middle', () => {
    const rect = { x: SLIDE_WIDTH - 210, y: 470, width: 400, height: 400 };
    expect(snapRect(rect, 2, 1350)).toEqual({ ...rect, x: SLIDE_WIDTH - 200, y: 475 });
  });

  test('leaves a photo alone when nothing is close', () => {
    const rect = { x: 100, y: 100, width: 300, height: 300 };
    expect(snapRect(rect, 3, 1350)).toEqual(rect);
  });
});

describe('hitTest', () => {
  test('picks the photo drawn on top', () => {
    const placements = [
      { id: 'under', x: 0, y: 0, width: 500 },
      { id: 'over', x: 300, y: 0, width: 500 },
    ];
    const aspects = new Map([
      ['under', 1],
      ['over', 1],
    ]);
    expect(hitTest(placements, aspects, 400, 100)?.id).toBe('over');
    expect(hitTest(placements, aspects, 100, 100)?.id).toBe('under');
    expect(hitTest(placements, aspects, 900, 100)).toBeNull();
  });
});

describe('panoramaSource', () => {
  test('covers the strip and pans along the spare axis', () => {
    // A 4000×1000 picture on a 2160×1350 strip has spare width.
    const left = panoramaSource(4000, 1000, 2160, 1350, 0);
    const right = panoramaSource(4000, 1000, 2160, 1350, 1);
    expect(left.sHeight).toBeCloseTo(1000);
    expect(left.sWidth).toBeCloseTo(1600);
    expect(left.sx).toBe(0);
    expect(right.sx).toBeCloseTo(2400);
    expect(right.sy).toBeCloseTo(0);
  });
});

describe('slideFileName', () => {
  test('pads the number so files sort in posting order', () => {
    expect(slideFileName(0, 3)).toBe('carousel-01.jpg');
    expect(slideFileName(9, 10)).toBe('carousel-10.jpg');
  });
});

describe('sideBySideCells', () => {
  test('fills the strip edge to edge, full height, growing in proportion when there is room', () => {
    const cells = sideBySideCells([0.2, 0.4, 0.2], 2, 1350);
    expect(cells.map((c) => c.width)).toEqual([540, 1080, 540]);
    expect(cells.every((c) => c.y === 0 && c.height === 1350)).toBe(true);
    cells.slice(1).forEach((cell, i) => expect(cell.x).toBe(cells[i].x + cells[i].width));
    expect(cells.at(-1)!.x + cells.at(-1)!.width).toBe(2 * SLIDE_WIDTH);
  });

  test('leaves an even gap between and around photos', () => {
    const cells = sideBySideCells([1, 1], 2, 1350, 20);
    expect(cells[0].x).toBe(20);
    expect(cells[1].x - (cells[0].x + cells[0].width)).toBe(20);
    expect(2 * SLIDE_WIDTH - (cells[1].x + cells[1].width)).toBe(20);
    expect(cells[0].height).toBe(1310);
  });
});

describe('sideBySideCells with mixed shapes', () => {
  test('trims a wide panorama before it trims a portrait', () => {
    // A 4:5 portrait, a 4:1 panorama and a square on 3 slides that can't hold them all.
    const cells = sideBySideCells([0.8, 4, 1], 3, 1350);
    expect(cells[0].width).toBe(1080);
    expect(cells[2].width).toBe(1080);
    expect(cells[1].width).toBe(1080);
  });

  test('keeps narrow photos whole while only the widest is too big', () => {
    const cells = sideBySideCells([0.8, 0.8, 4], 3, 1350);
    expect(cells[0].width).toBe(1080);
    expect(cells[1].width).toBe(1080);
    expect(cells[2].width).toBe(1080);
  });

  test('a single photo that fits is left at its full width', () => {
    const cells = sideBySideCells([0.4, 0.4, 3], 3, 1350);
    expect(cells[0].width).toBe(540);
    expect(cells[1].width).toBe(540);
    expect(cells[2].width).toBe(2160);
  });
});

describe('suggestedSlidesForRow', () => {
  test('counts slides from the photos’ combined width', () => {
    // Three 4:5 portraits fill exactly three 4:5 slides.
    expect(suggestedSlidesForRow([0.8, 0.8, 0.8], '4:5')).toBe(3);
  });
});

describe('coverCrop', () => {
  const cell = { x: 0, y: 0, width: 500, height: 1000 };
  test('crops a landscape photo to a tall slot, following the focus', () => {
    const left = coverCrop(2000, 1000, cell, { x: 0, y: 0.5 });
    const right = coverCrop(2000, 1000, cell, { x: 1, y: 0.5 });
    expect(left.sWidth).toBe(500);
    expect(left.sx).toBe(0);
    expect(right.sx).toBe(1500);
    expect(left.scale).toBe(1);
  });

  test('reports enlargement for a small photo', () => {
    expect(coverCrop(250, 500, cell).scale).toBe(2);
  });
});

describe('panFocus', () => {
  const cell = { x: 0, y: 0, width: 500, height: 1000 };
  test('dragging right reveals the left of the photo', () => {
    const next = panFocus({ x: 0.5, y: 0.5 }, 2000, 1000, cell, 300, 0);
    expect(next.x).toBeCloseTo(0.5 - 300 / 1500);
    expect(next.y).toBe(0.5);
  });

  test('stops at the edges of the photo', () => {
    expect(panFocus({ x: 0.5, y: 0.5 }, 2000, 1000, cell, 5000, 0).x).toBe(0);
  });
});
