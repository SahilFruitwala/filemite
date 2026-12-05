import { describe, expect, test } from 'vitest';

import { optimizeSvg, svgProblem } from './svg';

describe('svgProblem', () => {
  test('accepts SVG by type or extension', () => {
    expect(svgProblem(new File(['<svg/>'], 'icon.svg', { type: 'image/svg+xml' }))).toBeNull();
    expect(svgProblem(new File(['<svg/>'], 'icon.SVG', { type: '' }))).toBeNull();
    expect(svgProblem(new File(['x'], 'photo.png', { type: 'image/png' }))).toMatch(/isn’t an SVG/);
  });
});

describe('optimizeSvg', () => {
  test('strips comments, metadata and extra whitespace', () => {
    const input = `<?xml version="1.0"?>
      <!-- editor junk -->
      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">
        <metadata>secret</metadata>
        <rect x="0" y="0" width="10" height="10"/>
      </svg>`;
    const { output, original, optimized } = optimizeSvg(input);
    expect(output).toContain('<svg');
    expect(output).toContain('<rect');
    expect(output).not.toContain('secret');
    expect(output).not.toContain('editor junk');
    expect(output).not.toContain('<?xml');
    expect(optimized).toBeLessThan(original);
  });

  test('refuses script and event handlers', () => {
    expect(() => optimizeSvg('<svg><script>alert(1)</script></svg>')).toThrow(/script/);
    expect(() => optimizeSvg('<svg><rect onclick="x()"/></svg>')).toThrow(/script/);
  });

  test('refuses non-SVG markup', () => {
    expect(() => optimizeSvg('<html></html>')).toThrow(/doesn’t look like an SVG/);
  });
});
