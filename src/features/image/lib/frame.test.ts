import { describe, expect, test } from 'vitest';

import { DEFAULT_FRAME, frameLayout } from './frame';

describe('frameLayout', () => {
  test('a border and padding grow the canvas on every side', () => {
    const layout = frameLayout(100, 50, { radius: 0, border: 10, padding: 4 });
    expect([layout.width, layout.height]).toEqual([128, 78]);
    expect(layout.image).toEqual({ x: 14, y: 14, width: 100, height: 50 });
    expect([layout.border, layout.padding]).toEqual([10, 4]);
    expect(layout.radius).toBe(0);
  });

  test('radius is a percentage of the shorter side and never more than a half', () => {
    const layout = frameLayout(200, 100, { radius: 50, border: 0, padding: 0 });
    expect(layout.radius).toBe(50);
    expect([layout.width, layout.height]).toEqual([200, 100]);
  });

  test('defaults add a border and keep the photo’s size inside it', () => {
    const layout = frameLayout(300, 200, DEFAULT_FRAME);
    expect(layout.image.width).toBe(300);
    expect(layout.width).toBe(300 + DEFAULT_FRAME.border * 2);
  });
});
