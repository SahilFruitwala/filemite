import { expect, test } from 'vitest';

import { nextToolLabel, nextTools } from './next-tools';
import { getTool } from './tools';

function png(name = 'a.png') {
  return new File(['x'], name, { type: 'image/png' });
}

function pdf(name = 'a.pdf') {
  return new File(['x'], name, { type: 'application/pdf' });
}

function gif(name = 'a.gif') {
  return new File(['x'], name, { type: 'image/gif' });
}

test('after compressing one image, the next steps are resize, convert, crop', () => {
  const { primary, more } = nextTools([png()], 'image-compress');
  expect(primary.map((tool) => tool.id)).toEqual(['image-resize', 'image-convert', 'image-crop']);
  expect(more.map((tool) => tool.id)).not.toContain('image-compress');
  expect(more.length).toBeGreaterThan(0);
});

test('after converting one image, compress is first', () => {
  const { primary } = nextTools([png()], 'image-convert');
  expect(primary.map((tool) => tool.id)).toEqual(['image-compress', 'image-resize', 'image-crop']);
});

test('after resizing, next is compress, convert, crop', () => {
  const { primary } = nextTools([png()], 'image-resize');
  expect(primary.map((tool) => tool.id)).toEqual(['image-compress', 'image-convert', 'image-crop']);
});

test('a batch of images skips single-file tools like resize', () => {
  const { primary } = nextTools([png('a.png'), png('b.png'), png('c.png')], 'image-compress');
  expect(primary.map((tool) => tool.id)).toEqual(['image-convert', 'pdf-from-images', 'image-collage']);
  expect(primary.every((tool) => tool.id !== 'image-resize')).toBe(true);
});

test('the current tool is never offered, even as a “more” option', () => {
  const { primary, more } = nextTools([png()], 'image-watermark');
  expect([...primary, ...more].map((tool) => tool.id)).not.toContain('image-watermark');
});

test('a PDF result leads with compress, split, extract', () => {
  const { primary, more } = nextTools([pdf()], 'pdf-merge');
  expect(primary.map((tool) => tool.id)).toEqual(['pdf-compress', 'pdf-split', 'pdf-extract']);
  expect(more.map((tool) => tool.id)).not.toContain('pdf-merge');
});

test('several PDFs only offer tools that take a batch', () => {
  const { primary } = nextTools([pdf('a.pdf'), pdf('b.pdf')], 'pdf-split');
  expect(primary.map((tool) => tool.id)).toEqual(['pdf-merge']);
});

test('a GIF is not sent to server-side tools that would reject it', () => {
  const { primary, more } = nextTools([gif()], 'image-gif');
  const ids = [...primary, ...more].map((tool) => tool.id);
  expect(ids).not.toContain('image-compress');
  expect(ids).not.toContain('image-resize');
  expect(ids).not.toContain('image-convert');
  expect(ids[0]).toBe('image-crop');
});

test('empty or mixed files offer nothing', () => {
  expect(nextTools([], 'image-compress')).toEqual({ primary: [], more: [] });
  expect(nextTools([png(), pdf()], 'image-compress')).toEqual({ primary: [], more: [] });
});

test('from-images is labelled “To PDF” outside the PDF section', () => {
  expect(nextToolLabel(getTool('pdf-from-images'))).toBe('To PDF');
  expect(nextToolLabel(getTool('image-compress'))).toBe('Compress');
});

test('only real GIFs are treated as GIFs', () => {
  const { primary } = nextTools([png('gift-card.png')], 'image-crop');
  expect(primary.map((tool) => tool.id)).toContain('image-compress');
});
