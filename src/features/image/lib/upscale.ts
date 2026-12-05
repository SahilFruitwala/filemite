import { MAX_OUTPUT_DIMENSION } from '@/lib/limits';

export type UpscaleFactor = 2 | 4;

/**
 * Output size for a 2× or 4× upscale, clamped so neither side exceeds
 * `maxSide`. The scale is reduced (keeping the aspect ratio) when the
 * requested factor would blow the cap.
 */
export function upscaleSize(
  width: number,
  height: number,
  factor: UpscaleFactor,
  maxSide = MAX_OUTPUT_DIMENSION,
): { width: number; height: number; scale: number } {
  const longest = Math.max(width, height);
  const scale = Math.min(factor, maxSide / longest);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}

/**
 * A 3×3 unsharp-mask on RGB (alpha is left alone). `amount` 0 does nothing;
 * 1 is a strong ring. Used after a canvas upscale so the result isn't mushy.
 */
export function unsharp(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const t = Math.max(0, Math.min(1, amount));
  if (t === 0) return;
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[i + c] * 5;
        const neigh =
          copy[i - width * 4 + c] +
          copy[i + width * 4 + c] +
          copy[i - 4 + c] +
          copy[i + 4 + c];
        const sharp = center - neigh;
        data[i + c] = Math.max(0, Math.min(255, Math.round(copy[i + c] + t * (sharp - copy[i + c]))));
      }
    }
  }
}
