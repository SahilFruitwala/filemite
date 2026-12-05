/**
 * In-place pixel operations on RGBA data, restricted to a rectangle. They work
 * on plain `{ data, width, height }` so they run (and are tested) without a
 * canvas. Callers keep rectangles inside the image — see `clampRect`.
 */

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Rect = { x: number; y: number; width: number; height: number };

/** Packs RGBA into one pixel word in the platform's byte order. */
function packedRgba(rgba: [number, number, number, number]) {
  const bytes = new Uint8Array(4);
  bytes[0] = rgba[0];
  bytes[1] = rgba[1];
  bytes[2] = rgba[2];
  bytes[3] = rgba[3];
  return new Uint32Array(bytes.buffer)[0];
}

/** Paints the rectangle one solid colour. */
export function fillRect(image: Pixels, rect: Rect, rgba: [number, number, number, number]) {
  const { data, width } = image;
  if (rect.width <= 0 || rect.height <= 0) return;
  // Word-sized row fills: same bytes as the per-channel loop, far fewer stores.
  if (data.byteOffset % 4 === 0) {
    const packed = packedRgba(rgba);
    const view = new Uint32Array(data.buffer, data.byteOffset, (data.byteLength / 4) | 0);
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      const start = y * width + rect.x;
      view.fill(packed, start, start + rect.width);
    }
    return;
  }
  for (let y = rect.y; y < rect.y + rect.height; y++) {
    for (let x = rect.x; x < rect.x + rect.width; x++) {
      const i = (y * width + x) * 4;
      data[i] = rgba[0];
      data[i + 1] = rgba[1];
      data[i + 2] = rgba[2];
      data[i + 3] = rgba[3];
    }
  }
}

/** Replaces each `blockSize` square with its average colour. Blocks are aligned to the rectangle. */
export function pixelate(image: Pixels, rect: Rect, blockSize: number) {
  const { data, width } = image;
  const size = Math.max(1, Math.round(blockSize));
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;

  for (let by = rect.y; by < bottom; by += size) {
    for (let bx = rect.x; bx < right; bx += size) {
      const endX = Math.min(bx + size, right);
      const endY = Math.min(by + size, bottom);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let y = by; y < endY; y++) {
        for (let x = bx; x < endX; x++) {
          const i = (y * width + x) * 4;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          a += data[i + 3];
        }
      }
      const count = (endX - bx) * (endY - by);
      r = Math.round(r / count);
      g = Math.round(g / count);
      b = Math.round(b / count);
      a = Math.round(a / count);
      for (let y = by; y < endY; y++) {
        for (let x = bx; x < endX; x++) {
          const i = (y * width + x) * 4;
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = a;
        }
      }
    }
  }
}

/** mean[sum] is the window's mean, rounded as the original float pipeline rounded it. */
const MEAN_CACHE = new Map<number, Uint8Array>();

function meanTable(diameter: number) {
  const cached = MEAN_CACHE.get(diameter);
  if (cached) return cached;
  const mean = new Uint8Array(255 * diameter + 1);
  for (let sum = 0; sum < mean.length; sum++) mean[sum] = Math.round(Math.fround(sum / diameter));
  // Huge radii are rare; don't pin multi-megabyte tables.
  if (diameter <= 256) MEAN_CACHE.set(diameter, mean);
  return mean;
}

/**
 * Blurs the rectangle with three box-blur passes (a close match for a Gaussian).
 * Samples never leave the rectangle, so nothing outside it bleeds in.
 *
 * Each pass is a sliding-window mean with edge samples clamped to the
 * rectangle. Sums are whole numbers, so a lookup table turns a window sum into
 * its rounded mean without dividing. Column passes keep one running sum per
 * column and walk the region a row at a time, so memory is always read in order.
 */
export function boxBlur(image: Pixels, rect: Rect, radius: number) {
  const r = Math.max(0, Math.round(radius));
  const { width: w, height: h } = rect;
  if (r === 0 || w === 0 || h === 0) return;

  const { data, width } = image;
  const diameter = 2 * r + 1;
  const mean = meanTable(diameter);

  const stride = w * 4;
  const a = new Uint8Array(stride * h);
  const b = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const from = ((rect.y + y) * width + rect.x) * 4;
    a.set(data.subarray(from, from + stride), y * stride);
  }
  const sums = new Int32Array(stride);

  for (let round = 0; round < 3; round++) {
    blurRows(a, b, w, h, r, mean);
    blurColumns(b, a, w, h, r, mean, sums);
  }

  for (let y = 0; y < h; y++) {
    data.set(a.subarray(y * stride, (y + 1) * stride), ((rect.y + y) * width + rect.x) * 4);
  }
}

/** One horizontal box pass from `src` into `dst` (both `w`×`h` RGBA, tightly packed). */
function blurRows(src: Uint8Array, dst: Uint8Array, w: number, h: number, r: number, mean: Uint8Array) {
  const last = w - 1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    for (let k = -r; k <= r; k++) {
      const j = row + (k < 0 ? 0 : k > last ? last : k) * 4;
      s0 += src[j];
      s1 += src[j + 1];
      s2 += src[j + 2];
      s3 += src[j + 3];
    }
    for (let x = 0; x < w; x++) {
      const o = row + x * 4;
      dst[o] = mean[s0];
      dst[o + 1] = mean[s1];
      dst[o + 2] = mean[s2];
      dst[o + 3] = mean[s3];
      const out = row + (x < r ? 0 : x - r) * 4;
      const inn = row + (x + r + 1 > last ? last : x + r + 1) * 4;
      s0 += src[inn] - src[out];
      s1 += src[inn + 1] - src[out + 1];
      s2 += src[inn + 2] - src[out + 2];
      s3 += src[inn + 3] - src[out + 3];
    }
  }
}

/** One vertical box pass from `src` into `dst`, using `sums` (length w×4) as scratch. */
function blurColumns(
  src: Uint8Array,
  dst: Uint8Array,
  w: number,
  h: number,
  r: number,
  mean: Uint8Array,
  sums: Int32Array,
) {
  const stride = w * 4;
  const last = h - 1;
  sums.fill(0);
  for (let k = -r; k <= r; k++) {
    const row = (k < 0 ? 0 : k > last ? last : k) * stride;
    for (let i = 0; i < stride; i++) sums[i] += src[row + i];
  }
  for (let y = 0; y < h; y++) {
    const row = y * stride;
    const out = (y < r ? 0 : y - r) * stride;
    const inn = (y + r + 1 > last ? last : y + r + 1) * stride;
    for (let i = 0; i < stride; i++) {
      dst[row + i] = mean[sums[i]];
      sums[i] += src[inn + i] - src[out + i];
    }
  }
}
