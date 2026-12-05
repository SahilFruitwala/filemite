/**
 * The original, straightforward box blur, kept only as a test oracle: the fast
 * `boxBlur` in pixel-ops.ts must produce byte-identical output.
 */
import type { Pixels, Rect } from './pixel-ops';

/**
 * Blurs the rectangle with three box-blur passes (a close match for a Gaussian).
 * Samples never leave the rectangle, so nothing outside it bleeds in.
 */
export function referenceBoxBlur(image: Pixels, rect: Rect, radius: number) {
  const r = Math.max(0, Math.round(radius));
  if (r === 0 || rect.width === 0 || rect.height === 0) return;

  const { data, width } = image;
  // Work on a copy of just the region, as floats-in-bytes: one line at a time keeps memory small.
  const length = Math.max(rect.width, rect.height);
  const line = new Float32Array(length * 4);
  const out = new Float32Array(length * 4);

  const pass = (count: number, read: (index: number) => number, write: (index: number) => number) => {
    for (let i = 0; i < count; i++) {
      const o = read(i);
      for (let c = 0; c < 4; c++) line[i * 4 + c] = data[o + c];
    }
    // Sliding window with edge samples clamped to the line.
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += line[Math.min(count - 1, Math.max(0, k)) * 4 + c];
      for (let i = 0; i < count; i++) {
        out[i * 4 + c] = sum / (2 * r + 1);
        const leaving = Math.max(0, i - r);
        const entering = Math.min(count - 1, i + r + 1);
        sum += line[entering * 4 + c] - line[leaving * 4 + c];
      }
    }
    for (let i = 0; i < count; i++) {
      const o = write(i);
      for (let c = 0; c < 4; c++) data[o + c] = Math.round(out[i * 4 + c]);
    }
  };

  for (let round = 0; round < 3; round++) {
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      const row = (y * width + rect.x) * 4;
      pass(rect.width, (i) => row + i * 4, (i) => row + i * 4);
    }
    for (let x = rect.x; x < rect.x + rect.width; x++) {
      const column = (rect.y * width + x) * 4;
      pass(rect.height, (i) => column + i * width * 4, (i) => column + i * width * 4);
    }
  }
}
