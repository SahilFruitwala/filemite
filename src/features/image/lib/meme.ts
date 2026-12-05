/** Top and bottom captions in the classic meme layout. */

export type MemeCaption = { top: string; bottom: string };

export type MemeStyle = {
  /** Font size as a percentage of the image width. */
  sizePercent: number;
  color: string;
  outline: string;
};

export const DEFAULT_MEME_STYLE: MemeStyle = {
  sizePercent: 9,
  color: '#ffffff',
  outline: '#000000',
};

/** Impact-like stack: always available, so preview and export measure the same. */
export const MEME_FONT =
  'Impact, Haettenschweiler, "Arial Black", "Helvetica Neue", sans-serif';

export function fontSize(imageWidth: number, sizePercent: number) {
  return Math.max(12, Math.round((imageWidth * sizePercent) / 100));
}

/** Wraps `text` so each line fits in `maxWidth` at the current font. */
export function wrapCaption(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (context.measureText(next).width <= maxWidth) current = next;
    else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function paintMeme(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  width: number,
  height: number,
  caption: MemeCaption,
  style: MemeStyle,
) {
  context.drawImage(image, 0, 0, width, height);
  const size = fontSize(width, style.sizePercent);
  context.font = `bold ${size}px ${MEME_FONT}`;
  context.textAlign = 'center';
  context.lineJoin = 'round';
  context.miterLimit = 2;
  context.lineWidth = Math.max(2, Math.round(size * 0.12));
  context.strokeStyle = style.outline;
  context.fillStyle = style.color;
  const maxWidth = width * 0.92;
  const lineHeight = size * 1.05;
  const x = width / 2;

  const drawLines = (lines: string[], topY: number) => {
    lines.forEach((line, index) => {
      const y = topY + index * lineHeight;
      context.strokeText(line.toUpperCase(), x, y);
      context.fillText(line.toUpperCase(), x, y);
    });
  };

  context.textBaseline = 'top';
  const top = wrapCaption(context, caption.top, maxWidth);
  if (top.length) drawLines(top, Math.round(height * 0.04));

  context.textBaseline = 'bottom';
  const bottom = wrapCaption(context, caption.bottom, maxWidth);
  if (bottom.length) {
    const y = height - Math.round(height * 0.04) - (bottom.length - 1) * lineHeight;
    drawLines(bottom, y);
  }
}
