/**
 * Carries files between pages of the same tab — from the home page picker,
 * or from one tool's result to the next — in memory only. Nothing is
 * uploaded until the destination tool itself runs.
 */
import type { ToolId } from '@/lib/tools';

export type Handoff = {
  files: File[];
  /** Tool the files came from, when this is a result being chained. */
  from?: ToolId;
};

let pending: Handoff | null = null;

export function handOff(files: File[], from?: ToolId) {
  pending = files.length ? { files, from } : null;
}

/** Peek without consuming — used to greet the visitor on the destination page. */
export function peekHandoff(): Handoff | null {
  return pending;
}

/** Returns the waiting files once, then forgets them. */
export function takeHandoff(): File[] | null {
  const files = pending?.files ?? null;
  pending = null;
  return files;
}

export function fileFromBlob(blob: Blob, name: string): File {
  return new File([blob], name, { type: blob.type, lastModified: Date.now() });
}

export function fileFromBytes(bytes: Uint8Array, name: string, type: string): File {
  return new File([bytes as BlobPart], name, { type, lastModified: Date.now() });
}

export function fileFromOutput(
  file: { name: string; bytes: Uint8Array },
  type = 'application/pdf',
): File {
  return fileFromBytes(file.bytes, file.name, type);
}
