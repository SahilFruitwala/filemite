/**
 * Geometry for the Seamless Carousel maker. The carousel is one wide "strip"
 * made of equal slides laid edge to edge; each slide is saved as its own image.
 * Everything here is in strip pixels, where one slide is SLIDE_WIDTH wide.
 */

export const SLIDE_WIDTH = 1080;
export const MIN_SLIDES = 2;
export const MAX_SLIDES = 10;

export type SlideShape = '4:5' | '1:1' | '3:4';

export const SLIDE_SHAPES: { id: SlideShape; label: string; title: string; height: number }[] = [
  { id: '4:5', label: '4:5', title: 'Portrait, 1080 × 1350 — fills the most of the feed', height: 1350 },
  { id: '3:4', label: '3:4', title: 'Tall portrait, 1080 × 1440', height: 1440 },
  { id: '1:1', label: '1:1', title: 'Square, 1080 × 1080', height: 1080 },
];

export function slideHeight(shape: SlideShape): number {
  return SLIDE_SHAPES.find((item) => item.id === shape)?.height ?? 1350;
}

export type Rect = { x: number; y: number; width: number; height: number };

/** A photo placed on the strip. Its height always follows the photo's own aspect ratio. */
export type Placement = { id: string; x: number; y: number; width: number };

export function placementRect(placement: Placement, aspect: number): Rect {
  return { x: placement.x, y: placement.y, width: placement.width, height: placement.width / aspect };
}

/** Where slide `index` starts on the strip. */
export function slideX(index: number): number {
  return index * SLIDE_WIDTH;
}

/** The x positions of the cuts between slides. */
export function seams(slides: number): number[] {
  return Array.from({ length: Math.max(0, slides - 1) }, (_, i) => slideX(i + 1));
}

/** Slides that best fit a panorama of this aspect ratio without cropping much. */
export function suggestedSlides(imageAspect: number, shape: SlideShape): number {
  const slideAspect = SLIDE_WIDTH / slideHeight(shape);
  return clamp(Math.round(imageAspect / slideAspect), MIN_SLIDES, MAX_SLIDES);
}

/**
 * Spreads photos along the strip so that each cut has a photo across it — the
 * part that makes a swipe feel continuous. Up to one photo per cut, photos sit
 * on cuts spread across the strip; extra photos go in the middle of slides
 * between them. With more photos than cuts and slide middles, they're evenly
 * spaced. Heights zig-zag a little so the row doesn't look like a grid.
 */
export function arrangeAcrossSeams(
  photos: { id: string; aspect: number }[],
  slides: number,
  height: number,
): Placement[] {
  const count = photos.length;
  if (!count) return [];
  const total = slides * SLIDE_WIDTH;
  const centers = photoCenters(count, slides);
  const wanted = photos.map(({ aspect }, i) => height * (count > 1 && i % 2 ? 0.56 : 0.66) * aspect);
  // Split the space between neighbours in proportion to how wide each wants to be,
  // so a wide photo isn't held to the size of a narrow neighbour.
  // Each boundary also stays a little way from both anchors, so a very wide photo
  // can't squeeze a narrow neighbour off its cut.
  const bounds = [0];
  for (let i = 0; i < count - 1; i++) {
    const distance = centers[i + 1] - centers[i];
    const share = wanted[i] / (wanted[i] + wanted[i + 1]);
    const keep = Math.min(ANCHOR_ROOM, distance / 4);
    bounds.push(clamp(centers[i] + distance * share, centers[i] + keep, centers[i + 1] - keep));
  }
  bounds.push(total);
  return photos.map(({ id, aspect }, i) => {
    const lo = bounds[i];
    const hi = bounds[i + 1];
    const pad = Math.min(30, (hi - lo) * 0.04);
    const width = Math.min(hi - lo - pad * 2, wanted[i], total * 0.9);
    const photoHeight = width / aspect;
    // Centre on the anchor when there's room; otherwise slide over, keeping the cut inside the photo.
    const x = clamp(centers[i] - width / 2, lo + pad, hi - pad - width);
    const offset = count > 1 ? (i % 2 ? 0.08 : -0.06) * height : 0;
    const centerY = height / 2 + offset;
    return {
      id,
      x: Math.round(x),
      y: Math.round(clamp(centerY - photoHeight / 2, 0, Math.max(0, height - photoHeight))),
      width: Math.round(width),
    };
  });
}

/**
 * Least room kept on each side of a photo's anchor within its share. It is more
 * than the padding (at most 30), so the anchor always ends up inside the photo.
 */
const ANCHOR_ROOM = 40;

/** `count` indexes spread evenly over 0…length-1, ends included. */
function spread(count: number, length: number): number[] {
  if (count === 1) return [Math.floor((length - 1) / 2)];
  return Array.from({ length: count }, (_, i) => Math.round((i * (length - 1)) / (count - 1)));
}

/** Horizontal centres for `count` photos, left to right. */
function photoCenters(count: number, slides: number): number[] {
  const cuts = seams(slides);
  if (count <= cuts.length) return spread(count, cuts.length).map((i) => cuts[i]);
  const extras = count - cuts.length;
  if (extras <= slides) {
    const middles = spread(extras, slides).map((i) => slideX(i) + SLIDE_WIDTH / 2);
    return [...cuts, ...middles].sort((a, b) => a - b);
  }
  const step = (slides * SLIDE_WIDTH) / (count + 1);
  return Array.from({ length: count }, (_, i) => step * (i + 1));
}

/** How far a point may be from a guide before it snaps to it, in strip pixels. */
export const SNAP_DISTANCE = 18;

/**
 * Snaps a photo's centre to the nearest cut or slide middle, and its vertical
 * centre to the middle of the strip, when it's close.
 */
export function snapRect(rect: Rect, slides: number, height: number, distance = SNAP_DISTANCE): Rect {
  const centerX = rect.x + rect.width / 2;
  const centerY = rect.y + rect.height / 2;
  const xGuides = [
    ...seams(slides),
    ...Array.from({ length: slides }, (_, i) => slideX(i) + SLIDE_WIDTH / 2),
  ];
  let x = rect.x;
  let best = distance;
  for (const guide of xGuides) {
    const gap = Math.abs(guide - centerX);
    if (gap < best) {
      best = gap;
      x = guide - rect.width / 2;
    }
  }
  const y = Math.abs(height / 2 - centerY) < distance ? height / 2 - rect.height / 2 : rect.y;
  return { ...rect, x, y };
}

/** The topmost placement under a point (later placements draw on top), or null. */
export function hitTest(
  placements: Placement[],
  aspects: Map<string, number>,
  x: number,
  y: number,
): Placement | null {
  for (let i = placements.length - 1; i >= 0; i--) {
    const aspect = aspects.get(placements[i].id);
    if (!aspect) continue;
    const rect = placementRect(placements[i], aspect);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      return placements[i];
    }
  }
  return null;
}

/**
 * The part of a panorama to draw across the whole strip: it covers the strip
 * and `focus` (0–1) slides the crop along whichever axis has spare picture.
 */
export function panoramaSource(
  imageWidth: number,
  imageHeight: number,
  stripWidth: number,
  stripHeight: number,
  focus: number,
): { sx: number; sy: number; sWidth: number; sHeight: number } {
  const { sx, sy, sWidth, sHeight } = coverCrop(
    imageWidth,
    imageHeight,
    { x: 0, y: 0, width: stripWidth, height: stripHeight },
    { x: focus, y: focus },
  );
  return { sx, sy, sWidth, sHeight };
}

/** File names that keep the slides in posting order, e.g. carousel-01.jpg. */
export function slideFileName(index: number, slides: number, extension = 'jpg'): string {
  const digits = Math.max(2, String(slides).length);
  return `carousel-${String(index + 1).padStart(digits, '0')}.${extension}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Photos side by side, edge to edge and full height across the whole strip, so
 * the cuts between slides land inside photos. `gap` is the space between and
 * around photos, in strip pixels.
 *
 * Each photo wants its natural width at full height. When they don't all fit,
 * the widest photos give up width first (a panorama has plenty to spare; a
 * portrait cropped from the sides loses faces), so narrow photos stay whole as
 * long as possible. When there's room left over, every photo grows by the same
 * share, cropping a little from top and bottom.
 */
export function sideBySideCells(aspects: number[], slides: number, height: number, gap = 0): Rect[] {
  const count = aspects.length;
  if (!count) return [];
  const usable = slides * SLIDE_WIDTH - gap * (count + 1);
  const innerHeight = height - gap * 2;
  const natural = aspects.map((aspect) => aspect * innerHeight);
  const total = natural.reduce((a, b) => a + b, 0);
  const widths = total <= usable ? natural.map((w) => (w * usable) / total) : capWidths(natural, usable);

  const cells: Rect[] = [];
  let edge = 0;
  let running = 0;
  widths.forEach((width, i) => {
    // Round the running edge, not each width, so the cells use every pixel.
    running += width;
    const next = i === count - 1 ? usable : Math.round(running);
    cells.push({ x: gap * (i + 1) + edge, y: gap, width: next - edge, height: innerHeight });
    edge = next;
  });
  return cells;
}

/** Lowers a shared ceiling on the widths until they add up to `target`: the widest are trimmed first. */
function capWidths(widths: number[], target: number): number[] {
  const sorted = [...widths].sort((a, b) => a - b);
  let remaining = target;
  let cap = 0;
  for (let i = 0; i < sorted.length; i++) {
    const left = sorted.length - i;
    if (sorted[i] * left >= remaining) {
      cap = remaining / left;
      break;
    }
    remaining -= sorted[i];
  }
  return widths.map((w) => Math.min(w, cap));
}

/** Slides that show the photos side by side with the least cropping. */
export function suggestedSlidesForRow(aspects: number[], shape: SlideShape): number {
  const sum = aspects.reduce((a, b) => a + b, 0);
  return suggestedSlides(sum, shape);
}

export type Focus = { x: number; y: number };
export const CENTER: Focus = { x: 0.5, y: 0.5 };

/**
 * The part of a photo that fills `cell` without distortion. `focus` (0–1 on each
 * axis) chooses which part survives the crop; `scale` is output pixels per photo
 * pixel, so above 1 means the photo is being enlarged.
 */
export function coverCrop(imageWidth: number, imageHeight: number, cell: Rect, focus: Focus = CENTER) {
  const scale = Math.max(cell.width / imageWidth, cell.height / imageHeight);
  const sWidth = cell.width / scale;
  const sHeight = cell.height / scale;
  return {
    sx: (imageWidth - sWidth) * clamp(focus.x, 0, 1),
    sy: (imageHeight - sHeight) * clamp(focus.y, 0, 1),
    sWidth,
    sHeight,
    scale,
  };
}

/** Moves the crop by a drag of (dx, dy) output pixels, so the photo follows the pointer. */
export function panFocus(
  focus: Focus,
  imageWidth: number,
  imageHeight: number,
  cell: Rect,
  dx: number,
  dy: number,
): Focus {
  const { sWidth, sHeight, scale } = coverCrop(imageWidth, imageHeight, cell, focus);
  const spareX = imageWidth - sWidth;
  const spareY = imageHeight - sHeight;
  return {
    x: spareX > 0.5 ? clamp(focus.x - dx / scale / spareX, 0, 1) : 0.5,
    y: spareY > 0.5 ? clamp(focus.y - dy / scale / spareY, 0, 1) : 0.5,
  };
}

/**
 * Corner radius in strip pixels for a photo drawn in `rect`, from the
 * "Rounded corners" setting (a percentage of the slide width). Side by side
 * passes its `gap`: corners are only offered there with spacing between photos,
 * so at 0 spacing photos stay square whatever radius was set before. Never more
 * than half the shorter side, which would make the clip path invalid.
 */
export function cornerRadius(radiusPercent: number, rect: { width: number; height: number }, gap?: number): number {
  if (gap !== undefined && gap <= 0) return 0;
  return Math.max(0, Math.min((radiusPercent / 100) * SLIDE_WIDTH, rect.width / 2, rect.height / 2));
}

/** Enlargement past which a photo starts to look soft on Instagram. */
export const SOFT_SCALE = 1.5;
