import { beforeEach, describe, expect, it, vi } from 'vitest';

const capture = vi.hoisted(() => vi.fn());
vi.mock('@/lib/capture', () => ({ capture }));

import { captureToolError, classifyError, sizeBucket, toolErrorProperties } from './tool-error';

describe('sizeBucket', () => {
  it('buckets sizes and ignores bad input', () => {
    expect(sizeBucket(10)).toBe('lt_100kb');
    expect(sizeBucket(500 * 1024)).toBe('lt_1mb');
    expect(sizeBucket(3 * 1024 * 1024)).toBe('lt_4mb');
    expect(sizeBucket(200 * 1024 * 1024)).toBe('gte_64mb');
    expect(sizeBucket(undefined)).toBeUndefined();
    expect(sizeBucket(-1)).toBeUndefined();
    expect(sizeBucket(NaN)).toBeUndefined();
  });
});

describe('classifyError', () => {
  it('recognises the failures worth tracking', () => {
    expect(classifyError(new Error('The image could not be decoded (HEIC)'))).toBe('decode');
    expect(classifyError(new RangeError('Array buffer allocation failed'))).toBe('memory');
    expect(classifyError(new Error('Failed to load tesseract traineddata'))).toBe('model_load');
    expect(classifyError(new Error('Worker crashed'))).toBe('worker');
    expect(classifyError(Object.assign(new Error('x'), { status: 429 }))).toBe('quota');
    expect(classifyError(Object.assign(new Error('x'), { status: 0 }))).toBe('network');
    expect(classifyError(Object.assign(new Error('x'), { status: 503 }))).toBe('server');
    expect(classifyError('weird')).toBe('other');
    expect(classifyError(null)).toBe('other');
  });
});

describe('captureToolError', () => {
  beforeEach(() => capture.mockClear());

  it('sends only tool, stage, error name and class, and a size bucket', () => {
    const error = new Error('Could not decode “holiday-passport-scan.heic” for Jane Doe');
    captureToolError('image_convert', 'decode', error, 5 * 1024 * 1024);
    expect(capture).toHaveBeenCalledWith('tool_error', {
      tool: 'image_convert',
      stage: 'decode',
      error_name: 'Error',
      error_class: 'decode',
      file_size_bucket: 'lt_16mb',
    });
    const sent = JSON.stringify(capture.mock.calls);
    expect(sent).not.toMatch(/holiday|passport|Jane/);
  });

  it('drops a hostile error name and omits the bucket without a size', () => {
    const error = new Error('x');
    error.name = 'secret file name.png';
    const props = toolErrorProperties('image_ocr', 'model_load', error);
    expect(props.error_name).toBe('Unknown');
    expect('file_size_bucket' in props).toBe(false);
  });
});
