import { afterEach, expect, test } from 'vitest';

import { fileFromBlob, fileFromOutput, handOff, peekHandoff, takeHandoff } from './handoff';

afterEach(() => {
  takeHandoff();
});

test('handOff stores files in memory and takeHandoff returns them once', () => {
  const file = new File(['bytes'], 'photo.png', { type: 'image/png' });
  handOff([file], 'image-resize');
  expect(peekHandoff()).toEqual({ files: [file], from: 'image-resize' });
  expect(takeHandoff()).toEqual([file]);
  expect(takeHandoff()).toBeNull();
  expect(peekHandoff()).toBeNull();
});

test('an empty list clears any waiting files', () => {
  handOff([new File(['x'], 'a.png', { type: 'image/png' })]);
  handOff([]);
  expect(peekHandoff()).toBeNull();
  expect(takeHandoff()).toBeNull();
});

test('fileFromBlob keeps the name and type', () => {
  const blob = new Blob(['png'], { type: 'image/webp' });
  const file = fileFromBlob(blob, 'shot.webp');
  expect(file).toBeInstanceOf(File);
  expect(file.name).toBe('shot.webp');
  expect(file.type).toBe('image/webp');
});

test('fileFromOutput wraps PDF bytes', () => {
  const file = fileFromOutput({ name: 'merged.pdf', bytes: new Uint8Array([1, 2, 3]) });
  expect(file.name).toBe('merged.pdf');
  expect(file.type).toBe('application/pdf');
  expect(file.size).toBe(3);
});
