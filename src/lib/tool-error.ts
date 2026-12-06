import { capture } from '@/lib/capture';

/** Where in a tool's work the failure happened. */
export type ToolErrorStage = 'decode' | 'process' | 'encode' | 'worker' | 'model_load' | 'upload';

export type ToolErrorClass =
  | 'decode'
  | 'memory'
  | 'model_load'
  | 'worker'
  | 'network'
  | 'quota'
  | 'server'
  | 'other';

const KB = 1024;
const MB = 1024 * KB;

/** Coarse file size, so a failure can be tied to big files without sending the exact size. */
export function sizeBucket(bytes: number | undefined): string | undefined {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return undefined;
  if (bytes < 100 * KB) return 'lt_100kb';
  if (bytes < MB) return 'lt_1mb';
  if (bytes < 4 * MB) return 'lt_4mb';
  if (bytes < 16 * MB) return 'lt_16mb';
  if (bytes < 64 * MB) return 'lt_64mb';
  return 'gte_64mb';
}

/**
 * Sorts an error into a fixed set of classes. Only the class and the error's
 * constructor name leave this function, never the message, which can carry file names.
 */
export function classifyError(error: unknown): ToolErrorClass {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number') {
    if (status === 429) return 'quota';
    if (status === 0) return 'network';
    if (status >= 500) return 'server';
  }
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const text = `${name} ${message}`.toLowerCase();
  if (/out of memory|allocation|array buffer|memory access|too large|canvas.*(size|area)|rangeerror/.test(text)) {
    return 'memory';
  }
  if (/tesseract|traineddata|model|wasm|importscripts|failed to fetch dynamically|loading chunk/.test(text)) {
    return 'model_load';
  }
  if (/worker/.test(text)) return 'worker';
  if (/decode|heic|heif|unsupported|corrupt|invalid image|couldn.?t read|could not load|image.*load/.test(text)) {
    return 'decode';
  }
  if (/network|fetch|connection/.test(text)) return 'network';
  return 'other';
}

/** The properties of a `tool_error` event. Contains no file names, contents or error text. */
export function toolErrorProperties(
  toolId: string,
  stage: ToolErrorStage,
  error: unknown,
  fileSize?: number,
) {
  const name = error instanceof Error && /^[A-Za-z]{1,40}$/.test(error.name) ? error.name : 'Unknown';
  return {
    tool: toolId,
    stage,
    error_name: name,
    error_class: classifyError(error),
    ...(sizeBucket(fileSize) ? { file_size_bucket: sizeBucket(fileSize) } : {}),
  };
}

/** Reports a tool failure to analytics: tool id, stage, error class and a file size bucket only. */
export function captureToolError(toolId: string, stage: ToolErrorStage, error: unknown, fileSize?: number) {
  capture('tool_error', toolErrorProperties(toolId, stage, error, fileSize));
}
