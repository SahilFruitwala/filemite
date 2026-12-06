import { afterEach, expect, test, vi } from 'vitest';

import { fileFromBlob, fileFromOutput, handOff, materialize, peekHandoff, takeHandoff } from './handoff';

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

test('fileFromOutput copies nothing until it is materialized', () => {
  const bytes = new Uint8Array([1, 2, 3]);
  const lazy = fileFromOutput({ name: 'merged.pdf', bytes });
  expect(lazy).not.toBeInstanceOf(File);
  expect(lazy.name).toBe('merged.pdf');
  expect(lazy.type).toBe('application/pdf');
  const [file] = materialize([lazy]);
  expect(file).toBeInstanceOf(File);
  expect(file.size).toBe(3);
  expect(file.type).toBe('application/pdf');
});

test('materialize leaves real files alone', () => {
  const file = new File(['x'], 'a.png', { type: 'image/png' });
  expect(materialize([file])[0]).toBe(file);
});

test('files sent to one tool are not given to another', () => {
  const file = new File(['x'], 'a.png', { type: 'image/png' });
  vi.stubGlobal('window', { location: { pathname: '/image/convert' } });
  try {
    handOff([file], 'image-resize', '/image/compress');
    expect(peekHandoff()).toBeNull();
    expect(takeHandoff()).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

test('files reach the tool they were sent to', () => {
  const file = new File(['x'], 'a.png', { type: 'image/png' });
  vi.stubGlobal('window', { location: { pathname: '/image/compress/' } });
  try {
    handOff([file], 'image-resize', '/image/compress');
    expect(peekHandoff()?.from).toBe('image-resize');
    expect(takeHandoff()).toEqual([file]);
  } finally {
    vi.unstubAllGlobals();
  }
});
