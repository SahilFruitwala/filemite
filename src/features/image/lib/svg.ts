/**
 * Conservative SVG minifier. Strips comments, editor junk and extra
 * whitespace without rewriting paths — so the picture stays the same.
 */

const SCRIPT = /<script[\s>]/i;
const HANDLER = /\son[a-z]+\s*=/i;

export function svgProblem(file: File): string | null {
  const name = file.name.toLowerCase();
  const isSvg = file.type === 'image/svg+xml' || name.endsWith('.svg');
  if (!isSvg) return `“${file.name}” isn’t an SVG.`;
  return null;
}

export function optimizeSvg(input: string): { output: string; original: number; optimized: number } {
  if (SCRIPT.test(input) || HANDLER.test(input)) {
    throw new Error('This SVG contains script, which we won’t process.');
  }
  if (!/<svg[\s>]/i.test(input)) {
    throw new Error('This file doesn’t look like an SVG.');
  }

  let output = input.replace(/^\uFEFF/, '');
  output = output.replace(/<!--[\s\S]*?-->/g, '');
  output = output.replace(/<\?xml[\s\S]*?\?>/gi, '');
  output = output.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  output = output.replace(/<metadata[\s\S]*?<\/metadata>/gi, '');
  output = output.replace(/<(sodipodi|inkscape):[\s\S]*?\/>/gi, '');
  output = output.replace(/<\/?(sodipodi|inkscape):[\s\S]*?>/gi, '');
  output = output.replace(/\s(sodipodi|inkscape|xmlns:(sodipodi|inkscape)|data-name)\s*=\s*("[^"]*"|'[^']*')/gi, '');
  output = output.replace(/\s{2,}/g, ' ');
  output = output.replace(/>\s+</g, '><');
  output = output.trim();

  const original = new TextEncoder().encode(input).byteLength;
  const optimized = new TextEncoder().encode(output).byteLength;
  return { output, original, optimized };
}
