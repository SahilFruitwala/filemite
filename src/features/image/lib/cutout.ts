/**
 * Remove a plain backdrop by flooding from the edges. Pixels similar to the
 * sampled colour are made transparent; the subject is left alone.
 */
import type { Pixels } from './pixel-ops';

export type Rgb = [number, number, number];

/** Euclidean distance in RGB, 0–441.7 (√(3×255²)). */
export function rgbDistance(a: Rgb, b: Rgb) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/** Maps a 0–100 UI tolerance onto RGB distance. */
export function toleranceDistance(percent: number) {
  return (Math.max(0, Math.min(100, percent)) / 100) * rgbDistance([0, 0, 0], [255, 255, 255]);
}

/**
 * Backdrop colour from the edge pixels: the average of every pixel on the
 * border. A product shot on a studio sweep is close to this; a busy photo
 * will need a click-to-sample colour instead.
 */
export function edgeBackground(image: Pixels): Rgb {
  const { data, width, height } = image;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  const add = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] === 0) return;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    n++;
  };
  for (let x = 0; x < width; x++) {
    add(x, 0);
    if (height > 1) add(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    add(0, y);
    if (width > 1) add(width - 1, y);
  }
  if (!n) return [255, 255, 255];
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

/**
 * Flood-fills from every edge pixel whose colour is within `maxDistance` of
 * `color`, and sets those pixels' alpha to 0. Interior pixels of the same
 * colour are kept, so a matching shirt isn't punched through.
 */
export function removeBackground(image: Pixels, color: Rgb, maxDistance: number) {
  const { data, width, height } = image;
  const limit = Math.max(0, maxDistance);
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const p = y * width + x;
    if (seen[p]) return;
    const i = p * 4;
    if (data[i + 3] === 0) return;
    if (rgbDistance([data[i], data[i + 1], data[i + 2]], color) > limit) return;
    seen[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    if (height > 1) enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(0, y);
    if (width > 1) enqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    data[p * 4 + 3] = 0;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }
}

/**
 * Softens the cut: remaining opaque pixels next to a hole lose alpha in
 * `radius` passes, so the edge isn't a hard jag.
 */
export function featherAlpha(image: Pixels, radius: number) {
  const r = Math.max(0, Math.round(radius));
  if (r === 0) return;
  const { data, width, height } = image;
  const next = new Uint8Array(width * height);
  for (let pass = 0; pass < r; pass++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4 + 3;
        let min = data[i];
        if (x > 0) min = Math.min(min, data[i - 4]);
        if (x + 1 < width) min = Math.min(min, data[i + 4]);
        if (y > 0) min = Math.min(min, data[i - width * 4]);
        if (y + 1 < height) min = Math.min(min, data[i + width * 4]);
        next[y * width + x] = Math.round((data[i] + min) / 2);
      }
    }
    for (let p = 0; p < next.length; p++) data[p * 4 + 3] = next[p];
  }
}
