import { describe, expect, test } from 'vitest';

import { fontSize, wrapCaption } from './meme';

function measureContext(widths: Record<string, number>): CanvasRenderingContext2D {
  return {
    measureText: (text: string) => ({ width: widths[text] ?? text.length * 10 }),
  } as unknown as CanvasRenderingContext2D;
}

describe('fontSize', () => {
  test('scales with the image width and never goes below 12 px', () => {
    expect(fontSize(1000, 9)).toBe(90);
    expect(fontSize(50, 9)).toBe(12);
  });
});

describe('wrapCaption', () => {
  test('keeps a short caption on one line', () => {
    const context = measureContext({});
    expect(wrapCaption(context, 'ONE TWO', 1000)).toEqual(['ONE TWO']);
  });

  test('breaks when the next word would overflow', () => {
    const context = measureContext({
      HELLO: 40,
      'HELLO WORLD': 90,
      WORLD: 40,
    });
    expect(wrapCaption(context, 'HELLO WORLD', 50)).toEqual(['HELLO', 'WORLD']);
  });

  test('ignores extra spaces', () => {
    const context = measureContext({});
    expect(wrapCaption(context, '  a   b  ', 1000)).toEqual(['a b']);
    expect(wrapCaption(context, '   ', 100)).toEqual([]);
  });
});
